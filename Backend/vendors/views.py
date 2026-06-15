from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from datetime import timedelta
from django.db.models import Sum, Count
from django.db.models.functions import TruncDate
from .nigeria_states import NIGERIA_STATES
from products.models import Product
from orders.models import Order
from .models import Vendor, VendorShop
from subscriptions.models import VendorSubscription


# ─────────────────────────────────────────────
#  PUBLIC UTILITIES
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([AllowAny])
def get_states(request):
    """Return a list of all Nigerian states."""
    states = list(NIGERIA_STATES.keys())
    return Response(states)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_lgas(request):
    """Return a list of LGAs for a selected state."""
    state_name = request.query_params.get('state')
    if not state_name or state_name not in NIGERIA_STATES:
        return Response([])
    return Response(NIGERIA_STATES[state_name])


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def vendor_dashboard(request):
    """Return current dashboard status for a vendor"""
    user = request.user

    if user.is_staff:
        return Response({
            'is_staff': True,
            'has_subscription': True,
            'subscription_type': 'ADMIN',
            'can_setup_shop': True,
            'is_shop_active': True,
            'subscription_status': 'Active',
            'has_completed_first_payment': True,
            'shop_exists': False,
            'trial_info': {'on_trial': False, 'is_blocked': False}
        })

    # Auto-create profile if missing for vendors
    if user.is_vendor and not hasattr(user, 'vendor_profile'):
        Vendor.objects.create(
            user=user,
            full_name=user.full_name or "Vendor",
            business_name=f"{user.full_name or 'My'} Business",
            phone=user.phone_number or "000",
            state="Lagos",
            local_government="Ikeja",
            address="Update your address"
        )

    if hasattr(user, 'vendor_profile'):
        vendor = user.vendor_profile
        days_left = 0
        on_trial = vendor.subscription_status == 'Trial'
        is_blocked = not vendor.is_shop_active

        # Calculate days left based on subscription_status
        if on_trial and vendor.free_trial_expiry_date:
            remaining = (vendor.free_trial_expiry_date - timezone.now()).total_seconds() / (24 * 3600)
            days_left = max(0, int(remaining))
        elif vendor.subscription_status == 'Active':
            active_sub = VendorSubscription.objects.filter(
                vendor=vendor, status='Active'
            ).order_by('-expiry_date').first()
            if active_sub and active_sub.expiry_date:
                remaining = (active_sub.expiry_date - timezone.now()).total_seconds() / (24 * 3600)
                days_left = max(0, int(remaining))

        has_shop = hasattr(vendor, 'shop')
        shop_slug = vendor.shop.slug if has_shop else None
        shop_is_active = vendor.shop.is_active if has_shop else False
        shop_logo = None
        if has_shop and vendor.shop.logo:
            shop_logo = request.build_absolute_uri(vendor.shop.logo.url)

        return Response({
            'is_staff': False,
            'is_verified': vendor.is_verified,
            'is_shop_active': vendor.is_shop_active,
            'subscription_status': vendor.subscription_status,
            'has_completed_first_payment': vendor.has_completed_first_payment,
            # Legacy fields for backward compat
            'can_setup_shop': vendor.is_shop_active,
            'has_subscription': vendor.is_shop_active,
            'subscription_type': vendor.subscription_status,
            'payment_status': 'confirmed' if vendor.has_completed_first_payment else ('trial' if on_trial else 'none'),
            'days_remaining': days_left,
            'shop_exists': has_shop,
            'shop_slug': shop_slug,
            'shop_is_active': shop_is_active,
            'shop_logo': shop_logo,
            'business_mode': vendor.business_mode,
            'create_inventory_item_after_whatsapp_upload': vendor.create_inventory_item_after_whatsapp_upload,
            'subscription_warning': f"Your subscription expires in {days_left} days!" if 0 < days_left <= 7 else None,
            'trial_info': {
                'on_trial': on_trial,
                'claimed': vendor.free_trial_claimed,
                'is_blocked': is_blocked,
                'expiry_date': vendor.free_trial_expiry_date.isoformat() if vendor.free_trial_expiry_date else None,
            }
        })
    
    return Response({'error': 'Not a vendor'}, status=403)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def claim_free_trial(request):
    """Claim free trial for a vendor"""
    user = request.user
    if not hasattr(user, 'vendor_profile'):
        return Response({'error': 'Not a vendor profile found.'}, status=403)
    
    vendor = user.vendor_profile
    if vendor.free_trial_claimed:
        return Response({'error': 'Free trial already claimed.'}, status=400)
    
    from subscriptions.models import PlatformSettings
    settings = PlatformSettings.objects.first()
    duration = settings.trial_duration_days if settings else 14

    vendor.free_trial_claimed = True
    vendor.free_trial_start_date = timezone.now()
    vendor.free_trial_expiry_date = timezone.now() + timedelta(days=duration)
    vendor.subscription_status = 'Trial'
    vendor.is_shop_active = True
    vendor.save()
    
    return Response({'message': f'{duration}-day free trial activated! You can now set up your shop.'})


def get_daily_range():
    """Returns the start time of the current 12:00 AM - 11:59 PM cycle."""
    now = timezone.now()
    # Cycle starts at 12 AM today
    start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    return start


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    """Retrieve statistics for the dashboard based on user role with 1 AM reset logic"""
    user = request.user
    start_time = get_daily_range()
    from payments.models import Payment as SubscriptionPayment
    from customers.models import Sale as ShopSale, Payment as ShopPayment
    from django.db.models import Q

    if user.is_staff:
        # Platform-wide Daily stats (since 1 AM)
        # 1. Revenue: Confirmed/Delivered Marketplace Orders + Confirmed Shop Sales
        marketplace_revenue = Order.objects.filter(
            status__in=['Confirmed', 'Delivered'],
            created_at__gte=start_time
        ).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
        
        shop_revenue = ShopSale.objects.filter(
            status__in=['Confirmed', 'Paid', 'Part-Payment'],
            created_at__gte=start_time
        ).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
        
        total_revenue = marketplace_revenue + shop_revenue
        
        # 2. Orders: Marketplace Orders + Shop Sales
        marketplace_orders = Order.objects.filter(created_at__gte=start_time).count()
        shop_orders = ShopSale.objects.filter(created_at__gte=start_time).count()
        total_orders = marketplace_orders + shop_orders
        
        # 3. Payments: Subscription/Order Payments + Shop Payments
        marketplace_payments = SubscriptionPayment.objects.filter(
            status='paid',
            paid_at__gte=start_time
        ).aggregate(Sum('amount'))['amount__sum'] or 0
        
        shop_payments_sum = ShopPayment.objects.filter(
            created_at__gte=start_time
        ).aggregate(Sum('amount'))['amount__sum'] or 0
        
        total_payments = marketplace_payments + shop_payments_sum
        
        total_products = Product.objects.count()
        recent_orders = Order.objects.all().order_by('-created_at')[:5]
        low_stock_products = Product.objects.filter(quantity__lt=10).order_by('quantity')[:5]
        vendors = Vendor.objects.all()
    elif hasattr(user, 'vendor_profile'):
        vendor = user.vendor_profile
        # Vendor Daily stats (since 1 AM)
        # 1. Revenue
        marketplace_revenue = Order.objects.filter(
            vendor=vendor, 
            status__in=['Confirmed', 'Delivered'],
            created_at__gte=start_time
        ).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
        
        shop_revenue = ShopSale.objects.filter(
            vendor=vendor,
            status__in=['Confirmed', 'Paid', 'Part-Payment'],
            created_at__gte=start_time
        ).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
        
        total_revenue = marketplace_revenue + shop_revenue
        
        # 2. Orders
        marketplace_orders = Order.objects.filter(vendor=vendor, created_at__gte=start_time).count()
        shop_orders = ShopSale.objects.filter(vendor=vendor, created_at__gte=start_time).count()
        total_orders = marketplace_orders + shop_orders
        
        # 3. Payments
        # Marketplace order payments
        marketplace_payments = SubscriptionPayment.objects.filter(
            order__vendor=vendor,
            status='paid',
            paid_at__gte=start_time
        ).aggregate(Sum('amount'))['amount__sum'] or 0
        
        # Shop payments
        shop_payments_sum = ShopPayment.objects.filter(
            vendor=vendor,
            created_at__gte=start_time
        ).aggregate(Sum('amount'))['amount__sum'] or 0
        
        total_payments = marketplace_payments + shop_payments_sum
        
        total_products = Product.objects.filter(vendor=vendor).count()
        
        recent_orders = Order.objects.filter(vendor=vendor).order_by('-created_at')[:5]
        low_stock_products = Product.objects.filter(vendor=vendor, quantity__lt=10).order_by('quantity')[:5]
        vendors = []
    else:
        return Response({'error': 'Unauthorized'}, status=403)

    today = timezone.now().date()
    last_7_days = [today - timedelta(days=i) for i in range(6, -1, -1)]
    
    base_order_qs = Order.objects.filter(status__in=['Confirmed', 'Delivered'])
    if not user.is_staff and hasattr(user, 'vendor_profile'):
        base_order_qs = base_order_qs.filter(vendor=user.vendor_profile)
        
    from inventory.models import MostSoldItemDaily
    daily_analytics = MostSoldItemDaily.objects.filter(
        vendor=user.vendor_profile if hasattr(user, 'vendor_profile') else None,
        sale_date__gte=last_7_days[0]
    ) if not user.is_staff else MostSoldItemDaily.objects.filter(sale_date__gte=last_7_days[0])

    daily_revenue = daily_analytics.values('sale_date').annotate(
        revenue=Sum('total_selling_price')
    )
    
    revenue_dict = {item['sale_date']: item['revenue'] for item in daily_revenue}
    
    revenue_chart = []
    for d in last_7_days:
        revenue_chart.append({
            'name': d.strftime('%a'),
            'revenue': float(revenue_dict.get(d, 0) or 0)
        })

    return Response({
        'total_revenue': total_revenue,
        'total_orders': total_orders,
        'total_payments': total_payments,
        'total_products': total_products,
        'revenue_chart': revenue_chart,
        'recent_orders': [{
            'id': o.id,
            'customer_name': o.full_name,
            'total_amount': o.total_amount,
            'status': o.status,
            'created_at': o.created_at
        } for o in recent_orders],
        'low_stock_products': [{
            'id': p.id,
            'name': p.name,
            'stock_quantity': p.quantity,
            'product_code': f"P-{p.id:04d}"
        } for p in low_stock_products],
        'vendors': [{
            'id': v.id,
            'business_name': v.business_name,
            'is_verified': v.is_verified,
            'has_subscription': v.subscription_status in ['Trial', 'Active'],
            'subscription_type': v.subscription_status
        } for v in vendors]
    })


@api_view(['POST', 'PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def setup_shop(request):
    """Creates or updates the vendor shop"""
    user = request.user
    if not hasattr(user, 'vendor_profile'):
        return Response({'error': 'Not a vendor'}, status=403)

    vendor = user.vendor_profile
    
    if request.method == 'POST':
        if vendor.subscription_status not in ['Trial', 'Active']:
            return Response({'error': 'Subscription required to create a shop.'}, status=403)

        if hasattr(vendor, 'shop'):
            return Response({'error': 'Vendor already has a registered shop.'}, status=400)

        data = request.data
        import string, random

        raw_slug = data.get('slug', data.get('shop_name', '').lower().replace(' ', '-'))
        safe_slug = ''.join(c for c in raw_slug if c.isalnum() or c == '-')

        if VendorShop.objects.filter(slug=safe_slug).exists():
            safe_slug = f"{safe_slug}-{''.join(random.choices(string.ascii_lowercase + string.digits, k=4))}"

        shop = VendorShop.objects.create(
            vendor=vendor,
            shop_name=data.get('shop_name', 'My Shop'),
            slug=safe_slug,
            logo=request.FILES.get('logo'),
            phone=data.get('phone', vendor.phone),
            email=data.get('email', user.email),
            address=data.get('address', vendor.address),
            description=data.get('description', '')
        )

        # Update store/vendor branding fields
        for field in ['store_name', 'store_phone', 'store_email', 'store_address', 'store_website', 'store_tagline']:
            if field in data:
                setattr(shop, field, data[field])
        if 'store_logo' in request.FILES:
            shop.store_logo = request.FILES['store_logo']
        shop.save()

        return Response({'message': 'Shop created successfully!', 'shop_id': shop.id, 'slug': shop.slug})

    elif request.method in ['PUT', 'PATCH']:
        if not hasattr(vendor, 'shop'):
            return Response({'error': 'No shop found to update.'}, status=404)
        
        shop = vendor.shop
        data = request.data
        for field in ['shop_name', 'phone', 'email', 'address', 'whatsapp_number', 'description', 'is_active',
                      'store_name', 'store_phone', 'store_email', 'store_address', 'store_website', 'store_tagline']:
            if field in data:
                value = data[field]
                if field == 'is_active' and isinstance(value, str):
                    value = value.lower() == 'true'
                setattr(shop, field, value)
        
        if 'logo' in request.FILES:
            shop.logo = request.FILES['logo']
        if 'store_logo' in request.FILES:
            shop.store_logo = request.FILES['store_logo']
            
        shop.save()

        # Handle updating business settings on the Vendor profile
        for field in ['business_mode', 'create_inventory_item_after_whatsapp_upload']:
            if field in data:
                val = data[field]
                if field == 'create_inventory_item_after_whatsapp_upload' and isinstance(val, str):
                    val = val.lower() == 'true'
                setattr(vendor, field, val)

        # Sync changes back to Vendor profile
        vendor.business_name = shop.shop_name
        vendor.phone = shop.phone
        vendor.address = shop.address
        vendor.save()

        return Response({'message': 'Shop updated successfully and profile synced.'})

    return Response({'error': 'Method not allowed'}, status=405)


# ─────────────────────────────────────────────
#  PUBLIC SHOP LISTING
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([AllowAny])
def list_public_shops(request):
    """Public: list all active shops."""
    shops = VendorShop.objects.filter(is_active=True, vendor__is_shop_active=True).select_related('vendor')
    return Response([{
        'id': s.id,
        'vendor_id': s.vendor.id,
        'name': s.shop_name,
        'slug': s.slug,
        'logo': request.build_absolute_uri(s.logo.url) if s.logo else None,
        'description': s.description,
        'vendor_name': s.vendor.business_name
    } for s in shops])


@api_view(['GET'])
@permission_classes([AllowAny])
def public_product_list(request):
    """Public: list products visible in the Master Marketplace."""
    # Only show products explicitly marked for Master Shop visibility
    products = Product.objects.filter(
        is_active=True, is_master_visible=True, product_type='ecommerce',
        vendor__is_shop_active=True
    ).select_related('vendor', 'category').prefetch_related('images').order_by('-created_at')

    category_slug = request.query_params.get('category')
    if category_slug:
        products = products.filter(category__slug=category_slug)

    vendor_id = request.query_params.get('vendor_id')
    if vendor_id:
        products = products.filter(vendor_id=vendor_id)

    min_price = request.query_params.get('min_price')
    if min_price:
        products = products.filter(price__gte=min_price)

    max_price = request.query_params.get('max_price')
    if max_price:
        products = products.filter(price__lte=max_price)

    search = request.query_params.get('search')
    if search:
        from django.db.models import Q
        products = products.filter(Q(name__icontains=search) | Q(description__icontains=search))

    # Exclude products already in cart (passed as comma-separated IDs)
    exclude_ids = request.query_params.get('exclude_ids')
    if exclude_ids:
        try:
            ids = [int(i) for i in exclude_ids.split(',') if i.strip().isdigit()]
            products = products.exclude(id__in=ids)
        except ValueError:
            pass

    result = []
    for p in products:
        # Use prefetched images — no extra DB queries
        imgs = list(p.images.all())
        first_img_url = request.build_absolute_uri(imgs[0].image.url) if imgs else None
        all_img_urls = [request.build_absolute_uri(img.image.url) for img in imgs]
        result.append({
            'id': p.id,
            'name': p.name,
            'price': str(p.price),
            'quantity': p.quantity,
            'discount': getattr(p, 'discount_percentage', 0),
            'image': first_img_url,
            'images': all_img_urls,
            'vendor_name': p.vendor.business_name,
            'vendor_id': p.vendor.id,
            'category': p.category.name if p.category else None,
        })
    return Response(result)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_shop_details(request, slug):
    """Public: get specific shop details."""
    try:
        from django.db.models import Avg, Count
        from django.db.models.functions import Coalesce
        from .models import ShopVisitor

        shop = VendorShop.objects.get(slug=slug, is_active=True, vendor__is_shop_active=True)
        
        # Log visitor statistics
        try:
            ip_address = request.META.get('REMOTE_ADDR')
            session_key = request.session.session_key if request.session else None
            ShopVisitor.objects.create(vendor=shop.vendor, ip_address=ip_address, session_key=session_key)
        except Exception:
            pass
        products = Product.objects.filter(
            vendor=shop.vendor, is_active=True, product_type='ecommerce'
        ).annotate(
            avg_rating=Coalesce(Avg('reviews__rating'), 0.0),
            reviews_count=Count('reviews')
        ).prefetch_related('images').select_related('category').order_by('-avg_rating', '-created_at')

        product_list = []
        for p in products:
            imgs = list(p.images.all())  # uses prefetch cache
            product_list.append({
                'id': p.id,
                'name': p.name,
                'price': str(p.price),
                'quantity': p.quantity,
                'description': p.description,
                'discount': getattr(p, 'discount_percentage', 0),
                'image': request.build_absolute_uri(imgs[0].image.url) if imgs else None,
                'images': [request.build_absolute_uri(img.image.url) for img in imgs],
                'category_name': p.category.name if p.category else 'General',
                'rating': getattr(p, 'avg_rating', 0.0),
                'reviews_count': getattr(p, 'reviews_count', 0),
            })

        return Response({
            'id': shop.id,
            'name': shop.shop_name,
            'slug': shop.slug,
            'logo': request.build_absolute_uri(shop.logo.url) if shop.logo else None,
            'phone': shop.phone,
            'email': shop.email,
            'address': shop.address,
            'whatsapp_number': shop.whatsapp_number,
            'description': shop.description,
            'vendor_name': shop.vendor.business_name,
            'vendor_is_verified': shop.vendor.is_verified,
            'subscription_type': shop.vendor.subscription_status,
            'rating': 5.0,
            'review_count': 0,
            'products': product_list,
            'store_name': shop.store_name or shop.shop_name,
            'store_logo': request.build_absolute_uri(shop.store_logo.url) if shop.store_logo else (request.build_absolute_uri(shop.logo.url) if shop.logo else None),
            'store_phone': shop.store_phone or shop.phone,
            'store_email': shop.store_email or shop.email,
            'store_address': shop.store_address or shop.address,
            'store_website': shop.store_website or '',
            'store_tagline': shop.store_tagline or '',
        })
    except VendorShop.DoesNotExist:
        return Response({'error': 'Shop not found or inactive'}, status=404)


@api_view(['GET'])
@permission_classes([AllowAny])
def featured_vendors(request):
    """Return top 6 featured vendors (verified and subscribed)"""
    vendors = Vendor.objects.filter(
        is_verified=True, 
        shop__is_active=True,
        is_featured=True,
        subscription_status__in=['Trial', 'Active'],
    )[:6]
    data = []
    for v in vendors:
        data.append({
            'id': v.id,
            'business_name': v.business_name,
            'shop_slug': v.shop.slug,
            'shop_logo': request.build_absolute_uri(v.shop.logo.url) if v.shop.logo else None,
            'subscription_type': v.subscription_type
        })
    return Response(data)



# ─────────────────────────────────────────────
#  ADMIN: VENDOR MANAGEMENT
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_vendor_list(request):
    """Admin: List all vendors or create a new vendor."""
    if request.method == 'GET':
        vendors = Vendor.objects.all().select_related('user').order_by('-created_at')
        data = []
        for v in vendors:
            days_left = 0
            current_plan = v.subscription_status
            
            sub_start = None
            sub_end = None
            
            if v.subscription_status == 'Trial' and v.free_trial_expiry_date:
                sub_start = v.free_trial_start_date
                sub_end = v.free_trial_expiry_date
                days_left = max(0, (v.free_trial_expiry_date - timezone.now()).days)
            elif v.subscription_status == 'Active':
                # Since the old VendorSubscription system is deprecated, we will just say it's active.
                # If there's no explicit expiry date on Vendor yet, we default to 30 days or handle it gracefully.
                # The task didn't specify adding subscription_expiry_date to Vendor, but let's check if it exists
                if hasattr(v, 'subscription_expiry_date') and v.subscription_expiry_date:
                    sub_start = getattr(v, 'subscription_start_date', None)
                    sub_end = v.subscription_expiry_date
                    days_left = max(0, (v.subscription_expiry_date - timezone.now()).days)
                else:
                    days_left = 30 # Placeholder if no explicit expiry date is tracked yet
                    
            if v.subscription_status == 'Trial':
                current_plan = "Free Trial"
            elif v.subscription_status == 'Active':
                current_plan = "Paid Subscription"
            
            shop_name = None
            shop_slug = None
            shop_is_active = False
            if hasattr(v, 'shop'):
                try:
                    shop_name = v.shop.shop_name
                    shop_slug = v.shop.slug
                    shop_is_active = v.shop.is_active
                except:
                    pass

            data.append({
                'id': v.id,
                'full_name': v.full_name,
                'business_name': v.business_name,
                'email': v.user.email,
                'phone': v.phone,
                'state': v.state,
                'local_government': v.local_government,
                'address': v.address,
                'is_verified': v.is_verified,
                'has_subscription': v.subscription_status in ['Trial', 'Active'],
                'subscription_type': current_plan,
                'subscription_days_left': days_left,
                'subscription_start': sub_start,
                'subscription_end': sub_end,
                'can_setup_shop': v.subscription_status in ['Trial', 'Active'],
                'has_shop': hasattr(v, 'shop'),
                'shop_name': shop_name,
                'shop_slug': shop_slug,
                'shop_is_active': shop_is_active,
                'products_count': v.product_items.count(),
                'created_at': v.created_at,
                'ecommerce_enabled': v.access_control.ecommerce_enabled if hasattr(v, 'access_control') else True,
                'inventory_enabled': v.access_control.inventory_enabled if hasattr(v, 'access_control') else True,
            })
        return Response(data)

    elif request.method == 'POST':
        from accounts.serializers import VendorRegistrationSerializer
        serializer = VendorRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            vendor = serializer.save()
            vendor.is_verified = True
            vendor.is_shop_active = True
            vendor.subscription_status = "Active"
            vendor.save()
            return Response({'id': vendor.id, 'message': 'Vendor created successfully.'}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_vendor_detail(request, vendor_id):
    """Admin: Get, update, or delete a specific vendor."""
    try:
        vendor = Vendor.objects.get(id=vendor_id)
    except Vendor.DoesNotExist:
        return Response({'error': 'Vendor not found'}, status=404)

    if request.method == 'GET':
        days_left = 0
        current_plan = vendor.subscription_type or "None"
        active_sub = VendorSubscription.objects.filter(vendor=vendor, is_active=True).order_by('-end_date').first()
        sub_start = None
        sub_end = None

        if active_sub:
            days_left = max(0, (active_sub.end_date - timezone.now()).days)
            current_plan = active_sub.plan.name if active_sub.plan else "Paid"
            sub_start = active_sub.start_date
            sub_end = active_sub.end_date
        elif vendor.free_trial_claimed and vendor.free_trial_start_date:
            expiry = vendor.free_trial_start_date + timedelta(days=30)
            days_left = max(0, int((expiry - timezone.now()).total_seconds() / 86400))
            current_plan = "Free Trial"
            sub_start = vendor.free_trial_start_date
            sub_end = expiry

        shop_name = None
        if hasattr(vendor, 'shop'):
            try:
                shop_name = vendor.shop.shop_name
            except:
                pass

        return Response({
            'id': vendor.id,
            'full_name': vendor.full_name,
            'business_name': vendor.business_name,
            'email': vendor.user.email,
            'phone': vendor.phone,
            'state': vendor.state,
            'local_government': vendor.local_government,
            'address': vendor.address,
            'is_verified': vendor.is_verified,
            'has_subscription': (vendor.subscription_status in ['Trial', 'Active']) or (current_plan == "Free Trial" and days_left > 0),
            'subscription_type': current_plan,
            'subscription_days_left': days_left,
            'subscription_start': sub_start,
            'subscription_end': sub_end,
            'can_setup_shop': vendor.is_shop_active,
            'has_shop': hasattr(vendor, 'shop'),
            'shop_name': shop_name,
            'products_count': vendor.product_items.count(),
            'ecommerce_enabled': vendor.access_control.ecommerce_enabled if hasattr(vendor, 'access_control') else True,
            'inventory_enabled': vendor.access_control.inventory_enabled if hasattr(vendor, 'access_control') else True,
        })

    elif request.method in ['PUT', 'PATCH']:
        data = request.data
        for field in ['full_name', 'business_name', 'phone', 'state', 'local_government', 'address', 'is_verified', 'subscription_status', 'is_shop_active']:
            if field in data:
                setattr(vendor, field, data[field])
                
        if 'ecommerce_enabled' in data or 'inventory_enabled' in data:
            from vendors.models import BusinessAccessControl
            ac, _ = BusinessAccessControl.objects.get_or_create(vendor=vendor)
            if 'ecommerce_enabled' in data:
                ac.ecommerce_enabled = str(data['ecommerce_enabled']).lower() == 'true'
            if 'inventory_enabled' in data:
                ac.inventory_enabled = str(data['inventory_enabled']).lower() == 'true'
            try:
                ac.clean()
                ac.save()
            except Exception as e:
                from django.core.exceptions import ValidationError
                if isinstance(e, ValidationError):
                    return Response({'error': e.messages[0]}, status=400)
                return Response({'error': str(e)}, status=400)
        
        # Handle manual days adjustment
        if 'subscription_days_left' in data:
            days = int(data['subscription_days_left'])
            active_sub = VendorSubscription.objects.filter(vendor=vendor, is_active=True).order_by('-end_date').first()
            if active_sub:
                active_sub.end_date = timezone.now() + timedelta(days=days)
                active_sub.save()
            elif vendor.free_trial_claimed:
                vendor.free_trial_start_date = timezone.now() - timedelta(days=30-days)
                # This is a bit hacky for free trial but works
        
        vendor.save()
        return Response({'message': 'Vendor updated successfully.'})

    elif request.method == 'DELETE':
        vendor.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    return Response({'error': 'Method not allowed'}, status=405)


# ─────────────────────────────────────────────
#  ADMIN: SHOP MANAGEMENT
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_shop_list(request):
    """Admin: List all shops with full details."""
    shops = VendorShop.objects.all().select_related('vendor', 'vendor__user')
    data = []
    for s in shops:
        data.append({
            'id': s.id,
            'shop_name': s.shop_name,
            'slug': s.slug,
            'logo': request.build_absolute_uri(s.logo.url) if s.logo else None,
            'phone': s.phone,
            'email': s.email,
            'address': s.address,
            'whatsapp_number': s.whatsapp_number,
            'description': s.description,
            'is_active': s.is_active,
            'vendor_id': s.vendor.id,
            'vendor_name': s.vendor.business_name,
            'owner_name': s.vendor.full_name,
            'vendor_email': s.vendor.user.email,
            'is_verified': s.vendor.is_verified,
            'is_premium': s.vendor.subscription_status in ['Trial', 'Active'],
            'subscription_type': s.vendor.subscription_type if hasattr(s.vendor, 'subscription_type') else s.vendor.subscription_status,
            'products_count': s.products.count(),
            'created_at': s.created_at,
        })
    return Response(data)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_shop_detail(request, shop_id):
    """Admin: Get, update, or delete a specific shop."""
    try:
        shop = VendorShop.objects.get(id=shop_id)
    except VendorShop.DoesNotExist:
        return Response({'error': 'Shop not found'}, status=404)

    if request.method == 'GET':
        return Response({
            'id': shop.id,
            'shop_name': shop.shop_name,
            'slug': shop.slug,
            'logo': request.build_absolute_uri(shop.logo.url) if shop.logo else None,
            'phone': shop.phone,
            'email': shop.email,
            'address': shop.address,
            'whatsapp_number': shop.whatsapp_number,
            'description': shop.description,
            'is_active': shop.is_active,
            'vendor_id': shop.vendor.id,
            'vendor_name': shop.vendor.business_name,
            'vendor_email': shop.vendor.user.email,
            'is_verified': shop.vendor.is_verified,
            'is_premium': shop.vendor.subscription_status in ['Trial', 'Active'],
            'products_count': shop.products.count(),
        })

    elif request.method in ['PUT', 'PATCH']:
        data = request.data
        for field in ['shop_name', 'phone', 'email', 'address', 'whatsapp_number', 'description', 'is_active']:
            if field in data:
                setattr(shop, field, data[field])
        shop.save()
        return Response({'message': 'Shop updated successfully.'})

    elif request.method == 'DELETE':
        shop.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    return Response({'error': 'Method not allowed'}, status=405)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def vendor_analytics(request):
    """Return comprehensive analytics for the vendor dashboard"""
    user = request.user
    if not hasattr(user, 'vendor_profile'):
        return Response({'error': 'Vendor profile required'}, status=403)
        
    vendor = user.vendor_profile
    
    from django.db.models import Sum, F
    from django.utils import timezone
    from datetime import timedelta
    from orders.models import Order, OrderItem
    from customers.models import Sale, SaleItem
    from .models import ShopVisitor
    
    now = timezone.now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=today_start.weekday())
    month_start = today_start.replace(day=1)
    
    # 1. Revenue queries (confirmed, collected, delivered orders + confirmed, paid, part-payment sales)
    online_orders = Order.objects.filter(vendor=vendor)
    online_revenue_orders = online_orders.exclude(status__in=['Cancelled', 'Rejected'])
    
    shop_sales = Sale.objects.filter(vendor=vendor)
    shop_revenue_sales = shop_sales.exclude(status='Cancelled')
    
    # Revenue calculations
    online_rev_today = online_revenue_orders.filter(created_at__gte=today_start).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
    shop_rev_today = shop_revenue_sales.filter(created_at__gte=today_start).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
    revenue_today = float(online_rev_today + shop_rev_today)
    
    online_rev_week = online_revenue_orders.filter(created_at__gte=week_start).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
    shop_rev_week = shop_revenue_sales.filter(created_at__gte=week_start).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
    revenue_week = float(online_rev_week + shop_rev_week)
    
    online_rev_month = online_revenue_orders.filter(created_at__gte=month_start).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
    shop_rev_month = shop_revenue_sales.filter(created_at__gte=month_start).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
    revenue_month = float(online_rev_month + shop_rev_month)
    
    online_rev_total = online_revenue_orders.aggregate(Sum('total_amount'))['total_amount__sum'] or 0
    shop_rev_total = shop_revenue_sales.aggregate(Sum('total_amount'))['total_amount__sum'] or 0
    revenue_total = float(online_rev_total + shop_rev_total)
    
    # 2. Orders queries
    orders_today = online_orders.filter(created_at__gte=today_start).count() + shop_sales.filter(created_at__gte=today_start).count()
    orders_week = online_orders.filter(created_at__gte=week_start).count() + shop_sales.filter(created_at__gte=week_start).count()
    orders_month = online_orders.filter(created_at__gte=month_start).count() + shop_sales.filter(created_at__gte=month_start).count()
    orders_total = online_orders.count() + shop_sales.count()
    
    # 3. Visitors queries
    visitors_today = ShopVisitor.objects.filter(vendor=vendor, created_at__gte=today_start).count()
    visitors_week = ShopVisitor.objects.filter(vendor=vendor, created_at__gte=week_start).count()
    visitors_month = ShopVisitor.objects.filter(vendor=vendor, created_at__gte=month_start).count()
    visitors_total = ShopVisitor.objects.filter(vendor=vendor).count()
    
    # 4. Conversion Rate (Online Orders vs Visitors)
    online_ord_today = online_orders.filter(created_at__gte=today_start).count()
    online_ord_week = online_orders.filter(created_at__gte=week_start).count()
    online_ord_month = online_orders.filter(created_at__gte=month_start).count()
    online_ord_total = online_orders.count()
    
    cr_today = (online_ord_today / visitors_today * 100) if visitors_today > 0 else 0.0
    cr_week = (online_ord_week / visitors_week * 100) if visitors_week > 0 else 0.0
    cr_month = (online_ord_month / visitors_month * 100) if visitors_month > 0 else 0.0
    cr_total = (online_ord_total / visitors_total * 100) if visitors_total > 0 else 0.0
    
    # 5. Best selling products (Top 5 by Quantity)
    top_ecommerce_qty = OrderItem.objects.filter(order__vendor=vendor).exclude(order__status__in=['Cancelled', 'Rejected']) \
        .values('product__name') \
        .annotate(qty_sold=Sum('quantity'), revenue=Sum(F('quantity') * F('price'))) \
        .order_by('-qty_sold')[:5]
        
    top_shop_qty = SaleItem.objects.filter(sale__vendor=vendor).exclude(sale__status='Cancelled') \
        .values('item__name') \
        .annotate(qty_sold=Sum('quantity'), revenue=Sum('subtotal')) \
        .order_by('-qty_sold')[:5]
        
    best_sellers_qty = []
    for item in top_ecommerce_qty:
        if item['product__name']:
            best_sellers_qty.append({
                'name': item['product__name'],
                'type': 'Online Product',
                'qty': float(item['qty_sold']),
                'revenue': float(item['revenue'] or 0)
            })
    for item in top_shop_qty:
        if item['item__name']:
            best_sellers_qty.append({
                'name': item['item__name'],
                'type': 'Shop Item',
                'qty': float(item['qty_sold']),
                'revenue': float(item['revenue'] or 0)
            })
    best_sellers_qty = sorted(best_sellers_qty, key=lambda x: x['qty'], reverse=True)[:5]
    
    # Best selling products (Top 5 by Revenue)
    top_ecommerce_rev = OrderItem.objects.filter(order__vendor=vendor).exclude(order__status__in=['Cancelled', 'Rejected']) \
        .values('product__name') \
        .annotate(qty_sold=Sum('quantity'), revenue=Sum(F('quantity') * F('price'))) \
        .order_by('-revenue')[:5]
        
    top_shop_rev = SaleItem.objects.filter(sale__vendor=vendor).exclude(sale__status='Cancelled') \
        .values('item__name') \
        .annotate(qty_sold=Sum('quantity'), revenue=Sum('subtotal')) \
        .order_by('-revenue')[:5]
        
    best_sellers_revenue = []
    for item in top_ecommerce_rev:
        if item['product__name']:
            best_sellers_revenue.append({
                'name': item['product__name'],
                'type': 'Online Product',
                'qty': float(item['qty_sold']),
                'revenue': float(item['revenue'] or 0)
            })
    for item in top_shop_rev:
        if item['item__name']:
            best_sellers_revenue.append({
                'name': item['item__name'],
                'type': 'Shop Item',
                'qty': float(item['qty_sold']),
                'revenue': float(item['revenue'] or 0)
            })
    best_sellers_revenue = sorted(best_sellers_revenue, key=lambda x: x['revenue'], reverse=True)[:5]
    
    # 6. Chart data last 7 days
    chart_data = []
    for i in range(6, -1, -1):
        day = now - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        v_count = ShopVisitor.objects.filter(vendor=vendor, created_at__range=(day_start, day_end)).count()
        o_count = online_orders.filter(created_at__range=(day_start, day_end)).count()
        s_count = shop_sales.filter(created_at__range=(day_start, day_end)).count()
        
        chart_data.append({
            'name': day.strftime('%a'),
            'visitors': v_count,
            'orders': o_count + s_count,
            'online_orders': o_count,
            'shop_orders': s_count,
            'date': day.strftime('%Y-%m-%d')
        })
        
    return Response({
        'revenue': {
            'today': revenue_today,
            'week': revenue_week,
            'month': revenue_month,
            'total': revenue_total,
        },
        'orders': {
            'today': orders_today,
            'week': orders_week,
            'month': orders_month,
            'total': orders_total,
        },
        'visitors': {
            'today': visitors_today,
            'week': visitors_week,
            'month': visitors_month,
            'total': visitors_total,
        },
        'conversion_rate': {
            'today': cr_today,
            'week': cr_week,
            'month': cr_month,
            'total': cr_total,
        },
        'best_sellers_qty': best_sellers_qty,
        'best_sellers_revenue': best_sellers_revenue,
        'chart_data': chart_data
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def historical_analytics(request):
    """Retrieve historical analytics with time filtering"""
    user = request.user
    time_filter = request.query_params.get('time_filter', 'today')
    
    from django.utils import timezone
    from datetime import timedelta
    from django.db.models import Sum
    from orders.models import Order
    from payments.models import Payment as SubscriptionPayment
    from customers.models import Sale as ShopSale, Payment as ShopPayment
    from .models import Vendor

    now = timezone.now()
    if time_filter == 'today':
        start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif time_filter == 'week':
        start_date = now - timedelta(days=now.weekday())
        start_date = start_date.replace(hour=0, minute=0, second=0, microsecond=0)
    elif time_filter == 'month':
        start_date = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    elif time_filter == 'year':
        start_date = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    else:
        start_date = None

    def get_aggregated_data(vendor=None):
        order_qs = Order.objects.filter(status__in=['Confirmed', 'Delivered'])
        sale_qs = ShopSale.objects.filter(status__in=['Confirmed', 'Paid', 'Part-Payment'])
        sub_pay_qs = SubscriptionPayment.objects.filter(status='paid')
        shop_pay_qs = ShopPayment.objects.all()

        if vendor:
            order_qs = order_qs.filter(vendor=vendor)
            sale_qs = sale_qs.filter(vendor=vendor)
            sub_pay_qs = sub_pay_qs.filter(order__vendor=vendor)
            shop_pay_qs = shop_pay_qs.filter(vendor=vendor)

        if start_date:
            order_qs = order_qs.filter(created_at__gte=start_date)
            sale_qs = sale_qs.filter(created_at__gte=start_date)
            sub_pay_qs = sub_pay_qs.filter(paid_at__gte=start_date)
            shop_pay_qs = shop_pay_qs.filter(created_at__gte=start_date)

        marketplace_rev = order_qs.aggregate(Sum('total_amount'))['total_amount__sum'] or 0
        shop_rev = sale_qs.aggregate(Sum('total_amount'))['total_amount__sum'] or 0
        total_revenue = marketplace_rev + shop_rev

        marketplace_orders = order_qs.count()
        shop_orders = sale_qs.count()
        total_orders = marketplace_orders + shop_orders

        marketplace_payments = sub_pay_qs.aggregate(Sum('amount'))['amount__sum'] or 0
        shop_payments_sum = shop_pay_qs.aggregate(Sum('amount'))['amount__sum'] or 0
        total_payments = marketplace_payments + shop_payments_sum

        return {
            'revenue': total_revenue,
            'orders': total_orders,
            'payments': total_payments
        }

    if user.is_staff:
        summary = get_aggregated_data(None)
        vendors = Vendor.objects.all()
        vendor_breakdown = []
        for v in vendors:
            v_data = get_aggregated_data(v)
            vendor_breakdown.append({
                'id': v.id,
                'vendor_name': v.business_name,
                'revenue': v_data['revenue'],
                'orders': v_data['orders'],
                'payments': v_data['payments']
            })
        
        return Response({
            'summary': summary,
            'vendor_breakdown': vendor_breakdown
        })
    elif hasattr(user, 'vendor_profile'):
        summary = get_aggregated_data(user.vendor_profile)
        return Response({
            'summary': summary,
            'vendor_breakdown': []
        })
    else:
        return Response({'error': 'Unauthorized'}, status=403)
