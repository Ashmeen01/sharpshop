from rest_framework import status, permissions
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404
from .models import Category, Product, ProductImage, ProductVariant, ProductVideo
from .serializers import ProductSerializer, CategorySerializer
from vendors.models import Vendor, VendorShop

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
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
    if not vendor.has_subscription and not user.is_staff:
        return Response({'error': 'Subscription required before uploading products'}, status=status.HTTP_402_PAYMENT_REQUIRED)
    
    if not hasattr(vendor, 'shop'):
        return Response({'error': 'Shop must be created before uploading products'}, status=status.HTTP_400_BAD_REQUEST)
    
    data = request.data.copy()
    if user.is_staff:
        data['source'] = 'admin'
        
    serializer = ProductSerializer(data=data)
    
    if serializer.is_valid():
        product = serializer.save(vendor=vendor, shop=vendor.shop)
        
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
            
        return Response(ProductSerializer(product).data, status=status.HTTP_201_CREATED)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['PUT'])
@permission_classes([permissions.IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def update_product(request, product_id):
    user = request.user
    
    product = get_object_or_404(Product, id=product_id)
    
    # Check permissions
    if not user.is_staff and product.vendor != getattr(user, 'vendor_profile', None):
        return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)
        
    data = request.data.copy()
    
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
                        
        return Response(ProductSerializer(product).data, status=status.HTTP_200_OK)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def vendor_product_list(request):
    user = request.user
    if user.is_staff:
        products = Product.objects.all()
    elif hasattr(user, 'vendor_profile'):
        products = Product.objects.filter(vendor=user.vendor_profile)
    else:
        return Response([])
        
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
    
    if not vendor.has_subscription:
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
        videos = request.FILES.getlist('videos')
        for video in videos:
            from .models import ProductVideo
            ProductVideo.objects.create(product=product, video=video)
        
        return Response({'status': 'success', 'product_id': product.id}, status=status.HTTP_201_CREATED)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def category_list(request):
    categories = Category.objects.filter(is_active=True)
    serializer = CategorySerializer(categories, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated]) # Allow both for now, can restrict to staff later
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
