from rest_framework import status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import Order, OrderItem
from products.models import Product
from vendors.models import Vendor
from .serializers import OrderSerializer

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def create_order(request):
    data = request.data
    items_data = data.pop('items', [])
    
    if not items_data:
        return Response({'error': 'Order must contain at least one item'}, status=status.HTTP_400_BAD_REQUEST)

    # Group items by vendor to create separate orders per vendor
    vendor_items = {}
    for item in items_data:
        product_id = item.get('product')
        product = get_object_or_404(Product, id=product_id)
        vendor_id = product.vendor.id
        if vendor_id not in vendor_items:
            vendor_items[vendor_id] = []
        item['product_obj'] = product
        vendor_items[vendor_id].append(item)

    created_orders = []
    
    for vendor_id, v_items in vendor_items.items():
        vendor = Vendor.objects.get(id=vendor_id)
        
        # Calculate total for this vendor's order
        total_amount = sum(item['product_obj'].price * int(item.get('quantity', 1)) for item in v_items)
        
        order_data = {
            'full_name': data.get('full_name'),
            'email': data.get('email'),
            'phone': data.get('phone'),
            'address': data.get('address'),
        }
        
        order = Order.objects.create(
            vendor=vendor,
            customer=request.user,
            total_amount=total_amount,
            **order_data
        )
        
        for item in v_items:
            product = item['product_obj']
            quantity = int(item.get('quantity', 1))
            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=quantity,
                price=product.price,
                size=item.get('size'),
                color=item.get('color')
            )
            
            # Reduce product quantity
            if product.quantity >= quantity:
                product.quantity -= quantity
                product.save()

            # Sync to inventory: Disabled as per user request to separate Inventory and E-Shop
            # from inventory.models import InventoryProductLink
            # link = InventoryProductLink.objects.filter(online_product=product, sync_stock=True).first()
            # if link:
            #     from inventory.services import reduce_stock_fifo
            #     try:
            #         reduce_stock_fifo(
            #             user=request.user,
            #             item=link.inventory_item,
            #             quantity=quantity,
            #             reference_id=f"Order-{order.id}"
            #         )
            #     except Exception:
            #         pass
        created_orders.append(order)

    serializer = OrderSerializer(created_orders, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_201_CREATED)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def vendor_orders(request):
    user = request.user
    if user.is_staff:
        orders = Order.objects.all().order_by('-created_at')
    elif hasattr(user, 'vendor_profile'):
        orders = Order.objects.filter(vendor=user.vendor_profile).order_by('-created_at')
    else:
        return Response([])
        
    serializer = OrderSerializer(orders, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def customer_orders(request):
    orders = Order.objects.filter(customer=request.user).order_by('-created_at')
    serializer = OrderSerializer(orders, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['PATCH'])
@permission_classes([permissions.IsAuthenticated])
def update_order_status(request, order_id):
    order = get_object_or_404(Order, id=order_id)
    
    # Permission check: admin can update any, vendor can only update theirs
    user = request.user
    if not user.is_staff:
        if not hasattr(user, 'vendor_profile') or order.vendor != user.vendor_profile:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
            
    new_status = request.data.get('status')
    if new_status:
        # Check if it's a valid choice
        valid_choices = [c[0] for c in Order.STATUS_CHOICES]
        if new_status not in valid_choices:
            return Response({'error': f'Invalid status. Valid choices are {valid_choices}'}, status=status.HTTP_400_BAD_REQUEST)
            
        order.status = new_status
        order.save()
        
    serializer = OrderSerializer(order, context={'request': request})
    return Response(serializer.data)
