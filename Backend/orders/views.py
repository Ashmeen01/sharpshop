from rest_framework import status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from .models import Order, OrderItem
from products.models import Product
from vendors.models import Vendor
from .serializers import OrderSerializer
import io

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

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def get_order_detail(request, order_id):
    order = get_object_or_404(Order, id=order_id)
    user = request.user
    if not user.is_staff:
        if hasattr(user, 'vendor_profile'):
            if order.vendor != user.vendor_profile:
                return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        elif order.customer != user:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
    serializer = OrderSerializer(order, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def order_receipt_pdf(request, order_id):
    """Generate a downloadable 80mm thermal receipt PDF for an order."""
    order = get_object_or_404(Order, id=order_id)
    user = request.user
    if not user.is_staff:
        if hasattr(user, 'vendor_profile'):
            if order.vendor != user.vendor_profile:
                return HttpResponse('Permission denied', status=403)
        elif order.customer != user:
            return HttpResponse('Permission denied', status=403)

    try:
        from reportlab.lib.pagesizes import mm
        from reportlab.pdfgen import canvas
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import mm as mm_unit
        from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
    except ImportError:
        return HttpResponse('reportlab not installed. Run: pip install reportlab', status=500)

    # 80mm thermal roll width = 80mm, dynamic height
    page_width = 80 * mm_unit
    margin = 5 * mm_unit
    content_width = page_width - (2 * margin)

    # Build the PDF in memory
    buffer = io.BytesIO()
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('title', fontSize=10, fontName='Helvetica-Bold', alignment=TA_CENTER, spaceAfter=2)
    normal_style = ParagraphStyle('normal', fontSize=7, fontName='Helvetica', alignment=TA_LEFT, spaceAfter=1)
    center_style = ParagraphStyle('center', fontSize=7, fontName='Helvetica', alignment=TA_CENTER, spaceAfter=1)
    bold_style = ParagraphStyle('bold', fontSize=7, fontName='Helvetica-Bold', alignment=TA_LEFT, spaceAfter=1)
    right_style = ParagraphStyle('right', fontSize=7, fontName='Helvetica-Bold', alignment=TA_RIGHT, spaceAfter=1)
    small_style = ParagraphStyle('small', fontSize=6, fontName='Helvetica', alignment=TA_CENTER, spaceAfter=1, textColor=colors.grey)

    short_id = f"ORD-{str(order.id).zfill(5)}"
    
    story = []
    story.append(Paragraph(order.vendor.business_name if order.vendor else 'SharpShop', title_style))
    story.append(Paragraph('ORDER RECEIPT', ParagraphStyle('sub', fontSize=7, fontName='Helvetica-Bold', alignment=TA_CENTER, textColor=colors.grey)))
    story.append(Spacer(1, 3*mm_unit))
    story.append(Paragraph('─' * 32, center_style))
    story.append(Paragraph(f'Order: {short_id}', bold_style))
    story.append(Paragraph(f'Date: {order.created_at.strftime("%d %b %Y, %I:%M %p")}', normal_style))
    story.append(Paragraph(f'Status: {order.status}', normal_style))
    story.append(Spacer(1, 2*mm_unit))
    story.append(Paragraph('─' * 32, center_style))
    story.append(Paragraph('CUSTOMER', ParagraphStyle('sec', fontSize=6, fontName='Helvetica-Bold', alignment=TA_LEFT, textColor=colors.grey)))
    story.append(Paragraph(order.full_name or 'N/A', bold_style))
    story.append(Paragraph(order.phone or '', normal_style))
    if order.address:
        story.append(Paragraph(order.address, normal_style))
    story.append(Spacer(1, 2*mm_unit))
    story.append(Paragraph('─' * 32, center_style))
    story.append(Paragraph('ITEMS', ParagraphStyle('sec2', fontSize=6, fontName='Helvetica-Bold', alignment=TA_LEFT, textColor=colors.grey)))
    story.append(Spacer(1, 1*mm_unit))

    item_data = [['Item', 'Qty', 'Price', 'Total']]
    for item in order.items.all():
        name = (item.product.name if item.product else 'Unknown')[:20]
        item_data.append([
            name,
            str(item.quantity),
            f"{float(item.price):,.0f}",
            f"{float(item.price) * item.quantity:,.0f}"
        ])

    table = Table(item_data, colWidths=[content_width * 0.45, content_width * 0.1, content_width * 0.2, content_width * 0.25])
    table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 6.5),
        ('ALIGN', (1, 0), (-1, -1), 'RIGHT'),
        ('ALIGN', (0, 0), (0, -1), 'LEFT'),
        ('LINEBELOW', (0, 0), (-1, 0), 0.5, colors.black),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
    ]))
    story.append(table)
    story.append(Spacer(1, 2*mm_unit))
    story.append(Paragraph('─' * 32, center_style))
    story.append(Paragraph(f'TOTAL: \u20a6{float(order.total_amount):,.2f}', 
                 ParagraphStyle('total', fontSize=9, fontName='Helvetica-Bold', alignment=TA_RIGHT)))
    story.append(Spacer(1, 3*mm_unit))
    story.append(Paragraph('Thank you for your order!', center_style))
    story.append(Paragraph('Powered by SharpShop', small_style))

    # Calculate page height dynamically (estimate ~15mm per story item)
    page_height = max(150 * mm_unit, len(story) * 7 * mm_unit + 40 * mm_unit)
    
    doc = SimpleDocTemplate(
        buffer,
        pagesize=(page_width, page_height),
        rightMargin=margin, leftMargin=margin,
        topMargin=5*mm_unit, bottomMargin=5*mm_unit
    )
    doc.build(story)
    
    buffer.seek(0)
    response = HttpResponse(buffer.read(), content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="receipt-{short_id}.pdf"'
    return response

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

        # Send order status email to customer (non-blocking)
        try:
            customer = order.customer
            if customer and customer.email and not customer.email.endswith('@sharpshop.local'):
                from services.email_service import EmailService
                user_name = customer.full_name or customer.email.split('@')[0]
                order_number = f"ORD-{str(order.id).zfill(5)}"
                EmailService.send_order_status_email(
                    user_name=user_name,
                    email=customer.email,
                    order_number=order_number,
                    status=new_status,
                )
        except Exception:
            pass

        # Audit log the status change
        try:
            from accounts.audit import log_security_event
            log_security_event(
                user=user,
                action='ORDER_ACTION',
                resource=f'Order/{order.id} | Status changed to {new_status}',
                request=request,
            )
        except Exception:
            pass

    serializer = OrderSerializer(order, context={'request': request})
    return Response(serializer.data)
