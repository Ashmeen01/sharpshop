from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.response import Response
from rest_framework import status
from .models import Product, Category
from vendors.models import Vendor


# ─────────────────────────────────────────────
#  PRODUCT MANAGEMENT
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def product_list(request):
    """
    GET: Admin sees all products. Vendor sees own.
    POST: Create product. Admin must supply vendor_id.
    """
    user = request.user

    if request.method == 'GET':
        if user.is_staff:
            products = Product.objects.all().select_related('vendor', 'vendor__user', 'category').order_by('-created_at')
        elif hasattr(user, 'vendor_profile'):
            products = Product.objects.filter(vendor=user.vendor_profile).select_related('category').order_by('-created_at')
        else:
            return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)

        data = [{
            'id': p.id,
            'name': p.name,
            'slug': p.slug,
            'description': p.description,
            'price': str(p.price),
            'stock_quantity': p.stock_quantity,
            'image': request.build_absolute_uri(p.image.url) if p.image else None,
            'is_active': p.is_active,
            'vendor_id': p.vendor.id,
            'vendor_name': p.vendor.business_name,
            'category_id': p.category.id if p.category else None,
            'category_name': p.category.name if p.category else None,
            'created_at': p.created_at,
        } for p in products]
        return Response(data)

    elif request.method == 'POST':
        data = request.data

        # Resolve vendor
        if user.is_staff:
            vendor_id = data.get('vendor_id')
            if not vendor_id:
                return Response({'error': 'vendor_id is required for admin product creation.'}, status=status.HTTP_400_BAD_REQUEST)
            try:
                vendor = Vendor.objects.get(id=vendor_id)
            except Vendor.DoesNotExist:
                return Response({'error': 'Vendor not found.'}, status=status.HTTP_404_NOT_FOUND)
        elif hasattr(user, 'vendor_profile'):
            vendor = user.vendor_profile
        else:
            return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)

        # Resolve category
        category = None
        category_id = data.get('category_id')
        if category_id:
            try:
                category = Category.objects.get(id=category_id)
            except Category.DoesNotExist:
                pass

        # Generate a simple slug
        import re
        name = data.get('name', '')
        slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
        base_slug = slug
        counter = 1
        while Product.objects.filter(slug=slug).exists():
            slug = f"{base_slug}-{counter}"
            counter += 1

        product = Product.objects.create(
            vendor=vendor,
            name=name,
            slug=slug,
            description=data.get('description', ''),
            price=data.get('price', 0),
            stock_quantity=data.get('stock_quantity', 0),
            is_active=data.get('is_active', True),
            category=category,
        )

        return Response({
            'id': product.id,
            'name': product.name,
            'vendor_name': vendor.business_name,
            'message': 'Product created successfully.',
        }, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def product_detail(request, product_id):
    """
    GET/PUT/PATCH/DELETE a product.
    Admin can manage any product. Vendor can only manage their own.
    """
    user = request.user
    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return Response({'error': 'Product not found.'}, status=status.HTTP_404_NOT_FOUND)

    # Permission check
    if not user.is_staff:
        if not hasattr(user, 'vendor_profile') or product.vendor != user.vendor_profile:
            return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'GET':
        return Response({
            'id': product.id,
            'name': product.name,
            'description': product.description,
            'price': str(product.price),
            'stock_quantity': product.stock_quantity,
            'is_active': product.is_active,
            'vendor_id': product.vendor.id,
            'vendor_name': product.vendor.business_name,
            'category_id': product.category.id if product.category else None,
            'category_name': product.category.name if product.category else None,
            'image': request.build_absolute_uri(product.image.url) if product.image else None,
        })

    elif request.method in ['PUT', 'PATCH']:
        data = request.data
        for field in ['name', 'description', 'price', 'stock_quantity', 'is_active']:
            if field in data:
                setattr(product, field, data[field])
        product.save()
        return Response({'message': 'Product updated successfully.'})

    elif request.method == 'DELETE':
        product.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def adjust_stock(request, product_id):
    """
    Adjust stock quantity for a product.
    Admin can adjust any product. Vendor adjusts only their own.
    Body: { "adjustment": <int>, "type": "add" | "set" }
    """
    user = request.user
    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return Response({'error': 'Product not found.'}, status=status.HTTP_404_NOT_FOUND)

    if not user.is_staff:
        if not hasattr(user, 'vendor_profile') or product.vendor != user.vendor_profile:
            return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)

    adjustment = request.data.get('adjustment', 0)
    adj_type = request.data.get('type', 'add')  # 'add' or 'set'

    try:
        adjustment = int(adjustment)
    except (ValueError, TypeError):
        return Response({'error': 'adjustment must be an integer.'}, status=status.HTTP_400_BAD_REQUEST)

    if adj_type == 'set':
        product.stock_quantity = max(0, adjustment)
    else:  # add (can be negative to subtract)
        product.stock_quantity = max(0, product.stock_quantity + adjustment)

    product.save()
    return Response({
        'message': 'Stock adjusted successfully.',
        'new_stock': product.stock_quantity,
    })


# ─────────────────────────────────────────────
#  CATEGORIES
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([AllowAny])
def category_list(request):
    """Return all product categories."""
    categories = Category.objects.all()
    return Response([{'id': c.id, 'name': c.name, 'slug': c.slug} for c in categories])


# ─────────────────────────────────────────────
#  PUBLIC PRODUCT LIST
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([AllowAny])
def public_product_list(request):
    """Public: list active products with optional filtering."""
    products = Product.objects.filter(is_active=True).select_related('vendor', 'category').order_by('-created_at')

    category_slug = request.query_params.get('category')
    if category_slug:
        products = products.filter(category__slug=category_slug)

    search = request.query_params.get('search')
    if search:
        products = products.filter(name__icontains=search)

    return Response([{
        'id': p.id,
        'name': p.name,
        'price': str(p.price),
        'image': request.build_absolute_uri(p.image.url) if p.image else None,
        'vendor_name': p.vendor.business_name,
        'vendor_id': p.vendor.id,
        'category': p.category.name if p.category else None,
    } for p in products])
