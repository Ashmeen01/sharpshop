from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from products.models import Product, Category, ProductReview
from orders.models import OrderItem
from vendors.models import Vendor


# ─────────────────────────────────────────────
#  PRODUCT MANAGEMENT (REDIRECTED TO PRODUCTS APP)
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([AllowAny])
def public_product_list(request):
    """Public: list products visible in the Master Marketplace."""
    # Only show products explicitly marked for Master Shop visibility
    products = Product.objects.filter(
        is_active=True, is_master_visible=True, product_type='ecommerce'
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
        # Use prefetched images — no extra DB queries per product
        imgs = list(p.images.all())
        result.append({
            'id': p.id,
            'name': p.name,
            'price': str(p.price),
            'quantity': p.quantity,
            'discount': getattr(p, 'discount_percentage', 0),
            'image': request.build_absolute_uri(imgs[0].image.url) if imgs else None,
            'images': [request.build_absolute_uri(img.image.url) for img in imgs],
            'vendor_name': p.vendor.business_name,
            'vendor_id': p.vendor.id,
            'category': p.category.name if p.category else None,
        })
    return Response(result)




@api_view(['GET'])
@permission_classes([AllowAny])
def public_product_detail(request, product_id):
    """Public: get details for a specific product by ID or Slug."""
    try:
        if product_id.isdigit():
            product = get_object_or_404(Product, id=product_id, is_active=True, product_type='ecommerce')
        else:
            product = get_object_or_404(Product, slug=product_id, is_active=True, product_type='ecommerce')
    except:
        return Response({'error': 'Product not found'}, status=404)
    
    return Response({
        'id': product.id,
        'name': product.name,
        'description': product.description,
        'price': str(product.price),
        'quantity': product.quantity,
        'discount': getattr(product, 'discount_percentage', 0),
        'category': product.category.name if product.category else None,
        'category_slug': product.category.slug if product.category else None,
        'vendor_name': product.vendor.business_name,
        'vendor_id': product.vendor.id,
        'images': [request.build_absolute_uri(img.image.url) for img in product.images.all()],
        'videos': [{'id': vid.id, 'video': vid.video} for vid in product.videos.all()],
        'variants': [{
            'size': v.size,
            'color': v.color,
            'quantity': v.quantity
        } for v in product.variants.all()],
        'reviews': [{
            'id': r.id,
            'user': r.user.username,
            'rating': r.rating,
            'comment': r.comment,
            'image': request.build_absolute_uri(r.image.url) if r.image else None,
            'video': request.build_absolute_uri(r.video.url) if r.video else None,
            'date': r.created_at
        } for r in product.reviews.all().order_by('-created_at')],
        'can_review': OrderItem.objects.filter(
            order__customer=request.user, 
            product=product, 
            order__status='delivered'
        ).exists() if request.user.is_authenticated else False
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def submit_review(request, product_id):
    """Allow customers to review a product they purchased."""
    product = get_object_or_404(Product, id=product_id)
    
    # Check if they actually bought it and it was delivered
    has_purchased = OrderItem.objects.filter(
        order__customer=request.user, 
        product=product, 
        order__status='delivered'
    ).exists()
    
    if not has_purchased:
        return Response({'error': 'You can only review products you have purchased and received.'}, status=403)

    rating = request.data.get('rating', 5)
    comment = request.data.get('comment', '')
    image = request.FILES.get('image')
    video = request.FILES.get('video')

    review = ProductReview.objects.create(
        product=product,
        user=request.user,
        rating=int(rating),
        comment=comment,
        image=image,
        video=video
    )

    return Response({'message': 'Review submitted successfully!', 'id': review.id})


@api_view(['GET'])
@permission_classes([AllowAny])
def category_list(request):
    """Public: list all active categories."""
    categories = Category.objects.filter(is_active=True)
    return Response([{
        'id': c.id,
        'name': c.name,
        'slug': c.slug,
    } for c in categories])


# ─────────────────────────────────────────────
#  VENDOR/ADMIN MANAGEMENT
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def product_list(request):
    """Management: list products for the logged-in vendor or all for admin."""
    user = request.user
    if user.is_staff:
        products = Product.objects.all().select_related('vendor', 'category')
    elif hasattr(user, 'vendor_profile'):
        products = Product.objects.filter(vendor=user.vendor_profile).select_related('category')
    else:
        return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)
    
    return Response([{
        'id': p.id,
        'name': p.name,
        'price': str(p.price),
        'quantity': p.quantity,
        'is_active': p.is_active,
        'is_master_visible': p.is_master_visible,
        'category': p.category.name if p.category else None,
    } for p in products])


@api_view(['GET', 'DELETE'])
@permission_classes([IsAuthenticated])
def product_detail(request, product_id):
    """Management: get details or delete a specific product."""
    user = request.user
    product = get_object_or_404(Product, id=product_id)
    
    # Check permissions
    if not user.is_staff and product.vendor != getattr(user, 'vendor_profile', None):
        return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)
        
    if request.method == 'GET':
        return Response({
            'id': product.id,
            'name': product.name,
            'description': product.description,
            'price': str(product.price),
            'quantity': product.quantity,
            'is_active': product.is_active,
            'is_master_visible': product.is_master_visible,
            'category': product.category.id if product.category else None,
            'images': [request.build_absolute_uri(img.image.url) for img in product.images.all()]
        })
    
    elif request.method == 'DELETE':
        from orders.models import OrderItem
        from customers.models import SaleItem
        
        if OrderItem.objects.filter(product=product).exists() or SaleItem.objects.filter(item__product_links__online_product=product).exists():
            return Response({'error': 'Cannot delete product: It has been sold in orders or sales.'}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            product.delete()
            return Response({'status': 'success', 'message': 'Product deleted successfully'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def adjust_stock(request, product_id):
    """Management: adjust stock quantity for a product."""
    user = request.user
    product = get_object_or_404(Product, id=product_id)
    
    if not user.is_staff and product.vendor != getattr(user, 'vendor_profile', None):
        return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)
        
    adjustment = request.data.get('adjustment', 0)
    try:
        adjustment = int(adjustment)
    except (ValueError, TypeError):
        return Response({'error': 'Invalid adjustment value'}, status=status.HTTP_400_BAD_REQUEST)
        
    product.quantity += adjustment
    if product.quantity < 0:
        product.quantity = 0
    product.save()
    
    return Response({'status': 'success', 'new_quantity': product.quantity})
