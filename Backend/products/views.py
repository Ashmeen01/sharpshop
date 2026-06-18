from vendors.permissions import IsEcommerceEnabled
from rest_framework import status, permissions
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404
from .models import Category, Product, ProductImage, ProductVariant, ProductVideo
from .serializers import ProductSerializer, CategorySerializer
from vendors.models import Vendor, VendorShop

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
@parser_classes([MultiPartParser, FormParser])
def create_product(request):
    user = request.user
    if not user.is_vendor and not user.is_staff:
        return Response({'error': 'Only vendors can upload products'}, status=status.HTTP_403_FORBIDDEN)
    
    # Determine target vendor
    vendor_id = request.data.get('vendor')
    if user.is_staff and vendor_id:
        vendor = get_object_or_404(Vendor, id=vendor_id)
    elif hasattr(user, 'vendor_profile'):
        vendor = user.vendor_profile
    else:
        return Response({'error': 'Vendor profile required'}, status=status.HTTP_403_FORBIDDEN)
    
    # Step 7: Product Upload Restrictions
    if vendor.subscription_status not in ('Trial', 'Active') and not user.is_staff:
        return Response({'error': 'Subscription required before uploading products'}, status=status.HTTP_402_PAYMENT_REQUIRED)
    
    if not hasattr(vendor, 'shop'):
        return Response({'error': 'Shop must be created before uploading products'}, status=status.HTTP_400_BAD_REQUEST)
    
    data = request.data
    
    serializer = ProductSerializer(data=data)
    
    if serializer.is_valid():
        save_kwargs = {'vendor': vendor, 'shop': vendor.shop}
        if user.is_staff:
            save_kwargs['source'] = 'admin'
            
        product = serializer.save(**save_kwargs)
        
        # Handle multiple images
        images = request.FILES.getlist('images')
        for image in images:
            ProductImage.objects.create(product=product, image=image)
            
        # Handle variants (e.g. "XL,Red,10; L,Blue,5")
        variants_data = request.data.get('variants', '')
        if variants_data:
            for v_item in variants_data.split(';'):
                if not v_item.strip(): continue
                parts = v_item.split(',')
                if len(parts) >= 3:
                    ProductVariant.objects.create(
                        product=product,
                        size=parts[0].strip(),
                        color=parts[1].strip(),
                        quantity=int(parts[2].strip())
                    )
            
        # Handle videos
        videos = request.FILES.getlist('videos')
        if videos:
            import cloudinary.uploader
            for video in videos:
                try:
                    result = cloudinary.uploader.upload(video, resource_type="video", end_offset="30.0", folder="products/videos/")
                    ProductVideo.objects.create(product=product, video=result['secure_url'])
                except Exception as e:
                    pass
            
        return Response(ProductSerializer(product).data, status=status.HTTP_201_CREATED)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['PUT'])
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
@parser_classes([MultiPartParser, FormParser])
def update_product(request, product_id):
    user = request.user
    
    product = get_object_or_404(Product, id=product_id)
    
    # Check permissions
    if not user.is_staff and product.vendor != getattr(user, 'vendor_profile', None):
        return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)
        
    data = request.data
    
    serializer = ProductSerializer(product, data=data, partial=True)
    
    if serializer.is_valid():
        product = serializer.save()
        
        # Handle variants (e.g. "XL,Red,10; L,Blue,5")
        # If variants key is present, we completely replace existing variants
        if 'variants' in request.data:
            product.variants.all().delete()
            variants_data = request.data.get('variants', '')
            if variants_data:
                for v_item in variants_data.split(';'):
                    if not v_item.strip(): continue
                    parts = v_item.split(',')
                    if len(parts) >= 3:
                        ProductVariant.objects.create(
                            product=product,
                            size=parts[0].strip(),
                            color=parts[1].strip(),
                            quantity=int(parts[2].strip())
                        )
                        
        # Handle videos on update
        videos = request.FILES.getlist('videos')
        if videos:
            product.videos.all().delete()
            import cloudinary.uploader
            for video in videos:
                try:
                    result = cloudinary.uploader.upload(video, resource_type="video", end_offset="30.0", folder="products/videos/")
                    ProductVideo.objects.create(product=product, video=result['secure_url'])
                except Exception as e:
                    pass
                        
        return Response(ProductSerializer(product).data, status=status.HTTP_200_OK)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
def vendor_product_list(request):
    user = request.user
    
    # Get optional type filter (e.g. ?type=ecommerce or ?type=inventory)
    product_type = request.query_params.get('type')
    
    if user.is_staff:
        products = Product.objects.all()
    elif hasattr(user, 'vendor_profile'):
        products = Product.objects.filter(vendor=user.vendor_profile)
    else:
        return Response([])
        
    if product_type in ['ecommerce', 'inventory']:
        products = products.filter(product_type=product_type)
        
    serializer = ProductSerializer(products, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def master_product_list(request):
    # Step 8: Master Shop Visibility Logic
    products = Product.objects.filter(is_active=True, is_master_visible=True)
    serializer = ProductSerializer(products, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([permissions.AllowAny]) # Should use a secret key/token in production
def upload_whatsapp(request):
    # This would be called by the WhatsApp bot service
    phone_number = request.data.get('phone_number')
    vendor = get_object_or_404(Vendor, phone=phone_number)
    
    if vendor.subscription_status not in ('Trial', 'Active'):
        return Response({'error': 'Subscription required before uploading products'}, status=status.HTTP_402_PAYMENT_REQUIRED)
    
    if not hasattr(vendor, 'shop'):
        return Response({'error': 'Shop must be created before uploading products'}, status=status.HTTP_400_BAD_REQUEST)

    data = request.data.copy()
    data['source'] = 'whatsapp'
    
    # Find or create category
    category_name = data.get('category')
    if category_name:
        from django.utils.text import slugify
        category, _ = Category.objects.get_or_create(
            name=category_name, 
            defaults={'slug': slugify(category_name)}
        )
        data['category'] = category.id

    serializer = ProductSerializer(data=data)
    if serializer.is_valid():
        product = serializer.save(vendor=vendor, shop=vendor.shop)
        
        # Variants handling (e.g. "XL,Red,10; L,Blue,5")
        variants_data = data.get('variants', '')
        if variants_data:
            for v_item in variants_data.split(';'):
                parts = v_item.split(',')
                if len(parts) >= 3:
                    ProductVariant.objects.create(
                        product=product,
                        size=parts[0].strip(),
                        color=parts[1].strip(),
                        quantity=int(parts[2].strip())
                    )
        
        # Handle images for whatsapp
        images = request.FILES.getlist('images')
        for image in images:
            ProductImage.objects.create(product=product, image=image)
        
        # Handle videos for whatsapp
        images = request.FILES.getlist('images') # Keep compatibility
        
        # Check if settings allow creating inventory item after WhatsApp upload
        if vendor.create_inventory_item_after_whatsapp_upload:
            from inventory.models import Item, InventoryProductLink
            # Create corresponding inventory Item
            item = Item.objects.create(
                vendor=vendor,
                name=product.name,
                barcode=product.barcode,
                price=product.price,
                quantity=product.quantity,
                reorder_level=product.reorder_level,
                is_active=product.is_active
            )
            # Create InventoryProductLink
            InventoryProductLink.objects.create(
                inventory_item=item,
                online_product=product,
                sync_stock=False,
                sync_reports=True
            )
            # Create a default batch for the inventory item to hold the stock
            if product.quantity > 0:
                from inventory.models import Batch
                from django.utils import timezone
                expiry_date = timezone.now().date() + timezone.timedelta(days=365)
                Batch.objects.create(
                    item=item,
                    batch_no=f"WA-{timezone.now().strftime('%Y%m%d%H%M%S')}",
                    batch_type='production',
                    quantity_produced=product.quantity,
                    quantity_remaining=product.quantity,
                    production_date=timezone.now().date(),
                    expiry_date=expiry_date
                )
        
        return Response({'status': 'success', 'product_id': product.id}, status=status.HTTP_201_CREATED)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def category_list(request):
    categories = Category.objects.filter(is_active=True)
    serializer = CategorySerializer(categories, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([permissions.IsAdminUser])
def create_category(request):
    from django.utils.text import slugify
    data = request.data.copy()
    if 'name' in data and not data.get('slug'):
        data['slug'] = slugify(data['name'])
        
    serializer = CategorySerializer(data=data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([permissions.IsAdminUser])
def bulk_create_categories(request):
    """Admin: bulk create multiple categories at once."""
    from django.utils.text import slugify
    categories_data = request.data.get('categories', [])
    if not categories_data:
        return Response({'error': 'No categories provided'}, status=status.HTTP_400_BAD_REQUEST)
    
    created = []
    errors = []
    for item in categories_data:
        name = item.get('name', '').strip()
        if not name:
            continue
        slug = slugify(name)
        # Ensure slug uniqueness
        base_slug = slug
        counter = 1
        while Category.objects.filter(slug=slug).exists():
            slug = f"{base_slug}-{counter}"
            counter += 1
        
        cat = Category.objects.create(
            name=name,
            slug=slug,
            description=item.get('description', '') or ''
        )
        created.append(CategorySerializer(cat).data)
    
    return Response({'created': created, 'count': len(created)}, status=status.HTTP_201_CREATED)

@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([permissions.IsAdminUser])
def category_detail(request, category_id):
    """Admin: retrieve, update, or delete a single category."""
    from django.utils.text import slugify
    category = get_object_or_404(Category, id=category_id)
    
    if request.method == 'GET':
        return Response(CategorySerializer(category).data)
    
    if request.method == 'PATCH':
        data = request.data.copy()
        # Regenerate slug if name changed and no explicit slug provided
        if 'name' in data and not data.get('slug'):
            data['slug'] = slugify(data['name'])
        serializer = CategorySerializer(category, data=data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    if request.method == 'DELETE':
        category.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
def create_review(request):
    from .models import ProductReview
    from .serializers import ProductReviewSerializer
    product_id = request.data.get('product')
    user = request.user
    
    # Check if user already reviewed this product
    if ProductReview.objects.filter(product_id=product_id, user=user).exists():
        return Response({'error': 'You have already reviewed this product'}, status=status.HTTP_400_BAD_REQUEST)
        
    serializer = ProductReviewSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save(user=user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
def list_my_reviewed_products(request):
    from .models import ProductReview
    # Returns a list of product IDs that the user has reviewed
    reviewed_ids = ProductReview.objects.filter(user=request.user).values_list('product_id', flat=True)
    return Response(list(reviewed_ids))

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
def in_stock_products(request):
    """Return only products with stock > 0 and price > 0 for the current vendor."""
    from inventory.views import get_vendor
    from django.db.models import Q
    vendor = get_vendor(request.user)
    
    # Base filter for valid stock and price
    base_filter = Q(quantity__gt=0) & Q(price__gt=0)
    
    if request.user.is_staff:
        products = Product.objects.filter(base_filter).distinct()
    else:
        if not vendor:
            return Response({'error': 'Vendor profile required'}, status=403)
        products = Product.objects.filter(Q(vendor=vendor) & base_filter).distinct()
        
    serializer = ProductSerializer(products, many=True)
    return Response(serializer.data)
