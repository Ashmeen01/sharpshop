from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from vendors.models import Vendor
from products.models import Product, ProductReview
from orders.models import Order
from customers.models import Sale
from django.db.models import Avg

@api_view(['GET'])
@permission_classes([AllowAny])
def marketplace_stats(request):
    """Public: get marketplace statistics."""
    active_sellers = Vendor.objects.filter(shop_status='active').count()
    products_listed = Product.objects.filter(is_active=True, product_type='ecommerce').count()
    
    avg_rating = ProductReview.objects.aggregate(avg=Avg('rating'))['avg']
    if avg_rating:
        satisfaction = min(int((avg_rating / 5.0) * 100), 100)
    else:
        satisfaction = 0  # Real data: 0 if no reviews exist

    return Response({
        'active_sellers': active_sellers,
        'products_listed': products_listed,
        'satisfaction': satisfaction
    })

@api_view(['GET'])
@permission_classes([AllowAny])
def marketplace_recent_order(request):
    """Public: get a recent order or sale for the popup."""
    recent_order = Order.objects.filter(status='Confirmed').order_by('-created_at').first()
    recent_sale = Sale.objects.all().order_by('-created_at').first()
    
    if recent_order and recent_sale:
        if recent_order.created_at > recent_sale.created_at:
            chosen = ('Order', recent_order)
        else:
            chosen = ('Sale', recent_sale)
    elif recent_order:
        chosen = ('Order', recent_order)
    elif recent_sale:
        chosen = ('Sale', recent_sale)
    else:
        # Return 404 if there are literally zero orders or sales in the DB
        return Response({'detail': 'No recent transactions found'}, status=404)
        
    obj_type, obj = chosen
    
    if obj_type == 'Order':
        amount = obj.total_amount
        vendor_name = obj.vendor.business_name if obj.vendor else "a vendor"
        checkout_type = 'online checkout'
    else:
        amount = obj.total_amount
        vendor_name = obj.vendor.business_name if getattr(obj, 'vendor', None) else "a vendor"
        checkout_type = 'vendor checkout'
        
    return Response({
        'amount': str(amount),
        'vendor_name': vendor_name,
        'checkout_type': checkout_type,
        'created_at': obj.created_at.isoformat()
    })
