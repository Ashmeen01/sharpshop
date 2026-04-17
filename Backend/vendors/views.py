from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta
from django.db.models import Sum, Count
from .nigeria_states import NIGERIA_STATES
from marketplace.models import Product
from orders.models import Order
from .models import Vendor, VendorShop

@api_view(['GET'])
@permission_classes([AllowAny])
def get_states(request):
    """Return a list of all Nigerian states."""
    states = list(NIGERIA_STATES.keys())
    return Response(states)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_lgas(request):
    """Return a list of LGAs for a selected state under `state` query parameter."""
    state = request.query_params.get('state')
    if not state:
        return Response([])
    
    lgas = NIGERIA_STATES.get(state, [])
    return Response(lgas)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def vendor_dashboard(request):
    """Return current dashboard status for a vendor"""
    user = request.user
    
    # Staff/Admin logic
    if user.is_staff:
        return Response({
            'is_staff': True,
            'has_subscription': True, # Admin always has access
            'can_setup_shop': True,
            'shop_exists': False, # Admin doesn't necessarily have a shop
            'trial_info': {'on_trial': False, 'is_blocked': False}
        })

    if hasattr(user, 'vendor_profile'):
        vendor = user.vendor_profile
        
        # Trial Logic
        trial_days_left = 0
        is_blocked = False
        on_trial = False
        
        if vendor.free_trial_claimed and vendor.free_trial_start_date:
            expiry_date = vendor.free_trial_start_date + timedelta(days=30)
            remaining = (expiry_date - timezone.now()).days
            trial_days_left = max(0, remaining)
            on_trial = trial_days_left > 0
            
            # Block if trial ended and no valid payment confirmed
            if trial_days_left <= 0 and not vendor.has_subscription:
                is_blocked = True

        # Get active sub or pending sub if available to determine status
        from subscriptions.models import VendorSubscription
        pending_sub = VendorSubscription.objects.filter(vendor=vendor, payment_status='pending').first()
        
        return Response({
            'has_subscription': vendor.has_subscription,
            'subscription_type': vendor.subscription_type,
            'can_setup_shop': vendor.can_setup_shop,
            'payment_status': pending_sub.payment_status if pending_sub else (
                'confirmed' if vendor.has_subscription else 'none'
            ),
            'shop_exists': hasattr(vendor, 'shop'),
            'trial_info': {
                'claimed': vendor.free_trial_claimed,
                'days_left': trial_days_left,
                'on_trial': on_trial,
                'is_blocked': is_blocked
            }
        })
    return Response({'error': 'Not a vendor'}, status=403)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def claim_free_trial(request):
    """Allows a new vendor to claim a 30-day free trial"""
    user = request.user
    if not hasattr(user, 'vendor_profile'):
        return Response({'error': 'Not a vendor'}, status=403)
        
    vendor = user.vendor_profile
    if vendor.free_trial_claimed:
        return Response({'error': 'Free trial already claimed.'}, status=400)
        
    vendor.free_trial_claimed = True
    vendor.free_trial_start_date = timezone.now()
    vendor.can_setup_shop = True
    vendor.has_subscription = True
    vendor.save()
    
    return Response({
        'message': '30-day free trial claimed successfully!',
        'days_left': 30
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    """Retrieve statistics for the dashboard based on user role"""
    user = request.user
    
    if user.is_staff:
        # Global stats for Master Admin
        total_revenue = Order.objects.filter(status__in=['Confirmed', 'Delivered']).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
        total_orders = Order.objects.count()
        total_products = Product.objects.count()
        recent_orders = Order.objects.all().order_by('-created_at')[:5]
        low_stock_products = Product.objects.filter(stock_quantity__lt=10).order_by('stock_quantity')[:5]
    elif hasattr(user, 'vendor_profile'):
        # Vendor specific stats
        vendor = user.vendor_profile
        total_revenue = Order.objects.filter(vendor=vendor, status__in=['Confirmed', 'Delivered']).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
        total_orders = Order.objects.filter(vendor=vendor).count()
        total_products = Product.objects.filter(vendor=vendor).count()
        recent_orders = Order.objects.filter(vendor=vendor).order_by('-created_at')[:5]
        low_stock_products = Product.objects.filter(vendor=vendor, stock_quantity__lt=10).order_by('stock_quantity')[:5]
    else:
        return Response({'error': 'Unauthorized'}, status=403)

    return Response({
        'total_revenue': total_revenue,
        'total_orders': total_orders,
        'total_products': total_products,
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
            'stock_quantity': p.stock_quantity,
            'product_code': f"P-{p.id:04d}"
        } for p in low_stock_products],
        'vendors': [{
            'id': v.id,
            'business_name': v.business_name,
            'has_subscription': v.has_subscription,
            'on_trial': v.free_trial_claimed and (not v.has_subscription or v.free_trial_claimed), # Simplified for admin
            'is_verified': v.is_verified
        } for v in Vendor.objects.all()] if user.is_staff else None
    })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def setup_shop(request):
    """Creates the vendor shop if subscription constraints are met"""
    user = request.user
    if not hasattr(user, 'vendor_profile'):
        return Response({'error': 'Not a vendor'}, status=403)
        
    vendor = user.vendor_profile
    if not vendor.can_setup_shop:
        return Response({'error': 'Subscription required to create a shop.'}, status=403)
        
    if hasattr(vendor, 'shop'):
        return Response({'error': 'Vendor already has a registered shop.'}, status=400)
        
    data = request.data
    from .models import VendorShop
    import string
    import random
    
    # Simple slug generation if none provided
    raw_slug = data.get('slug', data.get('shop_name', '').lower().replace(' ', '-'))
    # Clean non alphanumeric chars
    safe_slug = ''.join(c for c in raw_slug if c.isalnum() or c == '-')
    
    # Ensure slug uniqueness
    if VendorShop.objects.filter(slug=safe_slug).exists():
        safe_slug = f"{safe_slug}-{''.join(random.choices(string.ascii_lowercase + string.digits, k=4))}"

    shop = VendorShop.objects.create(
        vendor=vendor,
        shop_name=data.get('shop_name', 'My Shop'),
        slug=safe_slug,
        phone=data.get('phone', vendor.phone),
        email=data.get('email', user.email),
        address=data.get('address', vendor.address),
        description=data.get('description', '')
    )
    
    return Response({'message': 'Shop created successfully!', 'shop_id': shop.id, 'slug': shop.slug})

@api_view(['GET'])
@permission_classes([AllowAny])
def list_public_shops(request):
    """Return a list of all active shops for the marketplace home page"""
    shops = VendorShop.objects.all().order_by('-created_at')
    
    data = []
    for shop in shops:
        data.append({
            'id': shop.id,
            'name': shop.shop_name,
            'slug': shop.slug,
            'description': shop.description,
            'logo': request.build_absolute_uri(shop.logo.url) if shop.logo else None,
            'rating': 4.8, # Placeholder for now
            'products_count': shop.vendor.products.count(),
            'is_premium': shop.vendor.has_subscription
        })
    
    return Response(data)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_shop_details(request, slug):
    """Return detailed shop info and its products by slug"""
    try:
        shop = VendorShop.objects.get(slug=slug)
        vendor = shop.vendor
        products = Product.objects.filter(vendor=vendor, is_active=True).order_by('-created_at')
        
        return Response({
            'name': shop.shop_name,
            'slug': shop.slug,
            'description': shop.description,
            'logo': request.build_absolute_uri(shop.logo.url) if shop.logo else None,
            'phone': shop.phone or vendor.phone,
            'email': shop.email or vendor.user.email,
            'address': shop.address or vendor.address,
            'rating': 4.8, # Placeholder
            'review_count': 0, # Placeholder
            'is_premium': vendor.has_subscription,
            'products': [{
                'id': p.id,
                'name': p.name,
                'price': p.price,
                'image': request.build_absolute_uri(p.image.url) if p.image else None,
                'vendor_id': vendor.id,
                'vendor_name': shop.shop_name,
                'is_premium': vendor.has_subscription
            } for p in products]
        })
    except VendorShop.DoesNotExist:
        return Response({'error': 'Shop not found'}, status=404)

