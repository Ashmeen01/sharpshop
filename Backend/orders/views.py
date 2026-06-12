from vendors.permissions import IsEcommerceEnabled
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
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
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
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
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
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
def customer_orders(request):
    orders = Order.objects.filter(customer=request.user).order_by('-created_at')
    serializer = OrderSerializer(orders, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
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
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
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
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import mm as mm_unit
        from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
        from reportlab.lib import colors
        from reports.pdf_branding import get_vendor_branding, get_image_flowable, format_price
    except ImportError:
        return HttpResponse('reportlab not installed. Run: pip install reportlab', status=500)

    # 80mm thermal roll width = 80mm, dynamic height
    page_width = 80 * mm_unit
    margin = 4 * mm_unit
    content_width = page_width - (2 * margin)

    # Build the PDF in memory
    buffer = io.BytesIO()
    
    vendor = order.vendor
    store_name, store_address, store_phone, store_email, logo_path, store_website, store_tagline = get_vendor_branding(vendor)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('title', fontSize=9, fontName='Helvetica-Bold', alignment=TA_CENTER, leading=11, spaceAfter=2)
    tagline_style = ParagraphStyle('tagline', fontSize=7, fontName='Helvetica-Oblique', alignment=TA_CENTER, leading=9, spaceAfter=2, textColor=colors.HexColor('#475569'))
    normal_style = ParagraphStyle('normal', fontSize=7, fontName='Helvetica', alignment=TA_LEFT, leading=9, spaceAfter=1)
    center_style = ParagraphStyle('center', fontSize=7, fontName='Helvetica', alignment=TA_CENTER, leading=9, spaceAfter=1)
    bold_style = ParagraphStyle('bold', fontSize=7, fontName='Helvetica-Bold', alignment=TA_LEFT, leading=9, spaceAfter=1)
    small_style = ParagraphStyle('small', fontSize=6.5, fontName='Helvetica', alignment=TA_CENTER, leading=8, spaceAfter=1, textColor=colors.HexColor('#64748B'))
    section_title = ParagraphStyle('sec_title', fontSize=6.5, fontName='Helvetica-Bold', alignment=TA_LEFT, spaceAfter=2, textColor=colors.HexColor('#475569'))

    short_id = f"ORD-{str(order.id).zfill(5)}"
    
    story = []
    
    # Helper to add modern separator
    def add_separator():
        tbl = Table([['']], colWidths=[content_width], rowHeights=[0.5])
        tbl.setStyle(TableStyle([
            ('LINEABOVE', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
            ('BOTTOMPADDING', (0,0), (-1,-1), 0),
            ('TOPPADDING', (0,0), (-1,-1), 0),
        ]))
        story.append(tbl)
        story.append(Spacer(1, 1.5*mm_unit))

    # 1. Store Logo at top
    if logo_path:
        logo_flowable = get_image_flowable(logo_path, max_width=35*mm_unit, max_height=20*mm_unit)
        if logo_flowable:
            logo_tbl = Table([[logo_flowable]], colWidths=[content_width])
            logo_tbl.setStyle(TableStyle([
                ('ALIGN', (0,0), (-1,-1), 'CENTER'),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ]))
            story.append(logo_tbl)

    # 2. Header text
    story.append(Paragraph(store_name.upper(), title_style))
    if store_tagline:
        story.append(Paragraph(store_tagline, tagline_style))
    story.append(Paragraph(f"Tel: {store_phone or 'N/A'}", center_style))
    story.append(Paragraph(store_address or '', center_style))
    story.append(Spacer(1, 2*mm_unit))
    
    add_separator()
    
    # 3. Order Information
    story.append(Paragraph(f"<b>Order:</b> {short_id}", normal_style))
    story.append(Paragraph(f"<b>Date:</b> {order.created_at.strftime('%d-%b-%Y %I:%M %p')}", normal_style))
    story.append(Paragraph(f"<b>Status:</b> {order.status}", normal_style))
    story.append(Spacer(1, 2*mm_unit))
    
    add_separator()
    
    # 4. Customer details
    story.append(Paragraph("CUSTOMER INFORMATION", section_title))
    story.append(Paragraph(order.full_name or 'Walk-in Customer', bold_style))
    if order.phone:
        story.append(Paragraph(f"Tel: {order.phone}", normal_style))
    if order.address:
        story.append(Paragraph(f"Address: {order.address}", normal_style))
    story.append(Spacer(1, 2*mm_unit))
    
    add_separator()
    
    # 5. Item List
    story.append(Paragraph("PRODUCTS", section_title))
    
    item_header_style = ParagraphStyle('item_hdr', fontSize=6.5, fontName='Helvetica-Bold')
    item_cell_style = ParagraphStyle('item_cell', fontSize=6.5, fontName='Helvetica')
    item_cell_right = ParagraphStyle('item_cell_r', fontSize=6.5, fontName='Helvetica', alignment=TA_RIGHT)
    item_cell_bold_right = ParagraphStyle('item_cell_br', fontSize=6.5, fontName='Helvetica-Bold', alignment=TA_RIGHT)
    
    item_data = [[
        Paragraph('Item', item_header_style),
        Paragraph('Qty', item_cell_bold_right),
        Paragraph('Price', item_cell_bold_right),
        Paragraph('Total', item_cell_bold_right)
    ]]
    
    for item in order.items.all():
        name = (item.product.name if item.product else 'Unknown Product')[:22]
        item_data.append([
            Paragraph(name, item_cell_style),
            Paragraph(str(item.quantity), item_cell_right),
            Paragraph(format_price(item.price), item_cell_right),
            Paragraph(format_price(float(item.price) * item.quantity), item_cell_right)
        ])
        
    item_table = Table(item_data, colWidths=[content_width * 0.45, content_width * 0.1, content_width * 0.2, content_width * 0.25])
    item_table.setStyle(TableStyle([
        ('LINEBELOW', (0, 0), (-1, 0), 0.5, colors.HexColor('#475569')),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
        ('RIGHTPADDING', (0, 0), (-1, -1), 0),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    story.append(item_table)
    story.append(Spacer(1, 2*mm_unit))
    
    add_separator()
    
    # 6. Total section
    story.append(Paragraph(f"TOTAL: {format_price(order.total_amount)}", ParagraphStyle('total_style', fontSize=8, fontName='Helvetica-Bold', alignment=TA_RIGHT)))
    story.append(Spacer(1, 3*mm_unit))
    
    # 7. Thank You message
    story.append(Paragraph("Thank you for your business!", center_style))
    story.append(Paragraph("Powered by Sharp Shop", small_style))

    # Calculate page height dynamically
    estimated_height = len(story) * 5 * mm_unit + 45 * mm_unit
    page_height = max(110 * mm_unit, estimated_height)
    
    doc = SimpleDocTemplate(
        buffer,
        pagesize=(page_width, page_height),
        rightMargin=margin, leftMargin=margin,
        topMargin=4*mm_unit, bottomMargin=4*mm_unit,
        title=f"Receipt_Order_{order.id}"
    )
    doc.build(story)
    
    buffer.seek(0)
    response = HttpResponse(buffer.read(), content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="receipt-{short_id}.pdf"'
    return response

@api_view(['PATCH'])
@permission_classes([permissions.IsAuthenticated, IsEcommerceEnabled])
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
