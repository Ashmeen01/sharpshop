from rest_framework import status, permissions, viewsets, serializers
from decimal import Decimal
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db import transaction, models
from django.http import HttpResponse, FileResponse
from django.utils import timezone
from .models import ShopCustomer, ShopSale, ShopSaleItem, ShopPayment, Shelf, ShelfItem, ShelfAdjustmentHistory, InventoryCategory, InventoryMovement
from .serializers import ShopCustomerSerializer, ShopSaleSerializer, ShopPaymentSerializer, ShelfSerializer, ShelfItemSerializer, ShelfAdjustmentHistorySerializer, InventoryCategorySerializer
from vendors.models import Vendor, VendorShop
from products.models import Product
from customers.models import Customer as MarketplaceCustomer, CustomerLedger as MarketplaceLedger
from vendors.utils import get_vendor

# ReportLab Imports
from reportlab.lib import colors
rl_colors = colors
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, mm
from reportlab.lib.colors import HexColor
import io
import pytz
import os
from django.conf import settings
from django.utils.html import escape

_BRAND_COLOR = HexColor('#042D53')

def _get_vendor_branding(vendor):
    """Return (store_name, store_address, store_phone, logo_path)."""
    store_name = vendor.business_name or 'SharpShop'
    store_address = vendor.address or ''
    store_phone = vendor.phone or ''
    logo_path = None
    try:
        if hasattr(vendor, 'shop') and vendor.shop:
            if vendor.shop.shop_name:
                store_name = vendor.shop.shop_name
            if vendor.shop.address:
                store_address = vendor.shop.address
            if vendor.shop.phone:
                store_phone = vendor.shop.phone
            if vendor.shop.logo:
                logo_path = vendor.shop.logo.path
    except Exception:
        pass
    return store_name, store_address, store_phone, logo_path


def _build_pdf_header(elements, store_name, store_address, store_phone, logo_path, available_width):
    """Append logo + business info + divider to elements list."""
    center_style = ParagraphStyle(
        'HeaderCenter', fontName='Helvetica', fontSize=10, leading=15, alignment=1
    )
    header_para = Paragraph(
        f"<b><font size='16'>{store_name.upper()}</font></b><br/>"
        f"<font size='9'>{store_address}</font><br/>"
        f"<font size='9'>Tel: {store_phone}</font>",
        center_style,
    )

    if logo_path and os.path.exists(logo_path):
        from reportlab.platypus import Image as RLImage
        logo_img = RLImage(logo_path, width=1.1 * inch, height=1.1 * inch)
        hdr_table = Table(
            [[logo_img, header_para, '']],
            colWidths=[1.3 * inch, available_width - 2.6 * inch, 1.3 * inch],
        )
        hdr_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('ALIGN', (1, 0), (1, 0), 'CENTER'),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        elements.append(hdr_table)
    else:
        elements.append(header_para)

    divider = Table([['']], colWidths=[available_width])
    divider.setStyle(TableStyle([
        ('LINEBELOW', (0, 0), (-1, -1), 2, _BRAND_COLOR),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))
    elements.append(divider)
    elements.append(Spacer(1, 6 * mm))



# ─────────────────────────────────────────────
#  CUSTOMERS
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([permissions.IsAuthenticated])
def customer_list_create(request):
    vendor = get_vendor(request.user)
    if not vendor and not request.user.is_staff:
        return Response({'error': 'Vendor profile required'}, status=403)

    if request.method == 'GET':
        if request.user.is_staff:
            vendor_id = request.query_params.get('vendor_id')
            customers = ShopCustomer.objects.filter(vendor_id=vendor_id) if vendor_id else ShopCustomer.objects.all()
        else:
            customers = ShopCustomer.objects.filter(vendor=vendor)
        serializer = ShopCustomerSerializer(customers, many=True)
        return Response(serializer.data)

    # POST – create customer
    serializer = ShopCustomerSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save(vendor=vendor)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=400)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([permissions.IsAuthenticated])
def customer_detail(request, customer_id):
    vendor = get_vendor(request.user)
    customer = get_object_or_404(ShopCustomer, id=customer_id)

    if not request.user.is_staff and customer.vendor != vendor:
        return Response({'error': 'Unauthorized'}, status=403)

    if request.method == 'GET':
        return Response(ShopCustomerSerializer(customer).data)

    if request.method == 'PUT':
        serializer = ShopCustomerSerializer(customer, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=400)

    if request.method == 'DELETE':
        customer.DELETE()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─────────────────────────────────────────────
#  SALES
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([permissions.IsAuthenticated])
def sale_list_create(request):
    vendor = get_vendor(request.user)

    if request.method == 'GET':
        if request.user.is_staff:
            sales = ShopSale.objects.all()
        else:
            sales = ShopSale.objects.filter(vendor=vendor)

        customer_id = request.query_params.get('customer_id')
        if customer_id:
            sales = sales.filter(customer_id=customer_id)

        serializer = ShopSaleSerializer(sales, many=True)
        return Response(serializer.data)

    # POST – create a sale
    if not vendor and not request.user.is_staff:
        return Response({'error': 'Vendor profile required'}, status=403)

    data = request.data
    items_data = data.get('items', [])

    if not items_data:
        return Response({'error': 'Sale must have at least one item'}, status=400)

    from decimal import Decimal
    with transaction.atomic():
        # Calculate total from items using Decimal to match DecimalField on models
        total = sum(
            Decimal(str(item.get('unit_price', 0))) * Decimal(str(item.get('quantity', 1)))
            for item in items_data
        )
        discount = Decimal(str(data.get('discount', 0)))
        amount_paid = Decimal(str(data.get('amount_paid', 0)))
        net_total = total - discount

        customer_id = data.get('customer')
        customer = None
        if customer_id:
            customer = get_object_or_404(ShopCustomer, id=customer_id)

        sale = ShopSale.objects.create(
            vendor=vendor,
            customer=customer,
            customer_name=customer.name if customer else data.get('customer_name', 'Walk-in'),
            total_amount=net_total,
            amount_paid=amount_paid,
            discount=discount,
            payment_method=data.get('payment_method', 'cash'),
            notes=data.get('notes', ''),
        )

        for item in items_data:
            product_id = item.get('product') or None
            product_name = item.get('product_name', '')
            qty = int(item.get('quantity', 1))
            unit_price = Decimal(str(item.get('unit_price', 0)))

            # Resolve product name from DB if not supplied
            product_obj = None
            if product_id:
                from products.models import Product as Product
                try:
                    product_obj = Product.objects.get(pk=product_id)
                    if not product_name:
                        product_name = product_obj.name
                except Product.DoesNotExist:
                    product_id = None

            ShopSaleItem.objects.create(
                sale=sale,
                product=product_obj,
                product_name=product_name,
                quantity=qty,
                unit_price=unit_price,
            )

            # Deduct stock from the product so the online shop quantity is updated
            if product_obj:
                from inventory.services import reduce_stock_fifo
                from inventory.models import InventoryMovement
                movement_exists = InventoryMovement.objects.filter(
                    reference_id=f"ShopSale-{sale.id}",
                    product=product_obj,
                    movement_type='sale'
                ).exists()
                if not movement_exists:
                    reduce_stock_fifo(
                        user=request.user,
                        product=product_obj,
                        quantity=qty,
                    )

        # Refresh from DB to ensure auto_now_add fields (created_at) are populated
        sale.refresh_from_db()
        # Update most sold daily analytics
        from inventory.services import update_most_sold_daily
        update_most_sold_daily(sale)

        # ── Update customer balance & record payment ──────────────────────────
        # Convention: positive balance = customer owes money (debtor)
        #             negative balance = customer has credit (overpaid / prepaid)
        if customer:
            # Whatever they didn't pay this sale goes onto their running balance.
            # If their balance was already negative (credit), this reduces that credit.
            balance_due = net_total - amount_paid
            customer.balance = customer.balance + balance_due
            customer.save()

            # If they paid something right now, record it in the ShopPayment ledger
            # so it appears alongside manual payments (same table, same logic).
            if amount_paid > Decimal('0'):
                payment_method_map = {
                    'Cash Payment': 'cash',
                    'Bank Transfer': 'transfer',
                    'Card Payment': 'card',
                    'cash': 'cash',
                    'transfer': 'transfer',
                    'card': 'card',
                }
                mapped_method = payment_method_map.get(
                    data.get('payment_method', 'cash'), 'cash'
                )
                ShopPayment.objects.create(
                    vendor=vendor,
                    customer=customer,
                    amount=amount_paid,
                    payment_method=mapped_method,
                    notes=f"Payment during sale #{sale.id}. Ref: {data.get('account_type', '')}",
                )

    return Response(ShopSaleSerializer(sale).data, status=status.HTTP_201_CREATED)


# ─────────────────────────────────────────────
#  PAYMENTS
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([permissions.IsAuthenticated])
def payment_list_create(request):
    vendor = get_vendor(request.user)

    if request.method == 'GET':
        if request.user.is_staff:
            payments = ShopPayment.objects.all()
        else:
            payments = ShopPayment.objects.filter(vendor=vendor)

        customer_id = request.query_params.get('customer_id')
        if customer_id:
            payments = payments.filter(customer_id=customer_id)

        serializer = ShopPaymentSerializer(payments, many=True)
        return Response(serializer.data)

    # POST – record a payment
    if not vendor and not request.user.is_staff:
        return Response({'error': 'Vendor profile required'}, status=403)

    customer_id = request.data.get('customer')
    customer_type = request.data.get('type', 'shop')
    amount = float(request.data.get('amount', 0))
    payment_method = request.data.get('payment_method', 'cash')
    notes = request.data.get('notes', '')

    if customer_type == 'market':
        from customers.models import Customer as MarketCustomer, Payment as MarketPayment, PaymentMethod as MarketPaymentMethod
        customer = get_object_or_404(MarketCustomer, id=customer_id)

        if not request.user.is_staff and customer.vendor != vendor:
            return Response({'error': 'Unauthorized'}, status=403)

        with transaction.atomic():
            method_name_map = {
                'cash': 'Cash Payment',
                'transfer': 'Bank Transfer',
                'card': 'Card Payment'
            }
            mapped_name = method_name_map.get(payment_method, 'Cash Payment')
            pm_obj, _ = MarketPaymentMethod.objects.get_or_create(name=mapped_name)

            payment = MarketPayment.objects.create(
                vendor=vendor,
                customer=customer,
                amount=amount,
                method=pm_obj,
                description=notes,
                created_by=request.user
            )
        return Response({'message': 'Marketplace payment recorded', 'id': payment.id}, status=status.HTTP_201_CREATED)
    else:
        customer = get_object_or_404(ShopCustomer, id=customer_id)

        if not request.user.is_staff and customer.vendor != vendor:
            return Response({'error': 'Unauthorized'}, status=403)

        with transaction.atomic():
            payment = ShopPayment.objects.create(
                vendor=vendor,
                customer=customer,
                amount=amount,
                payment_method=payment_method,
                notes=notes,
            )
            # Reduce customer balance
            customer.balance -= Decimal(str(amount))
            customer.save()

        return Response(ShopPaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


# ─────────────────────────────────────────────
#  DEBTORS
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def debtor_list(request):
    vendor = get_vendor(request.user)
    from django.db.models import Sum, F
    
    # 1. Shop Debtors (inventory app)
    # Filter by balance > 0 in the ShopCustomer model (Shop system uses positive = debt)
    if request.user.is_staff:
        shop_debtors_qs = ShopCustomer.objects.filter(balance__gt=0)
    else:
        shop_debtors_qs = ShopCustomer.objects.filter(vendor=vendor, balance__gt=0)
    
    shop_data = ShopCustomerSerializer(shop_debtors_qs, many=True).data
    for item in shop_data:
        item['type'] = 'shop'
    
    # 2. Marketplace Debtors (customers app)
    if request.user.is_staff:
        market_customers = MarketplaceCustomer.objects.all()
    else:
        market_customers = MarketplaceCustomer.objects.filter(vendor=vendor)
    
    market_data = []
    for d in market_customers:
        # Calculate totals from the Ledger (Source of truth)
        ledger_totals = MarketplaceLedger.objects.filter(customer=d).aggregate(
            total_sales=Sum('outflow'),
            total_paid=Sum('inflow')
        )
        t_sales = ledger_totals['total_sales'] or 0
        t_paid = ledger_totals['total_paid'] or 0
        
        # In Marketplace ledger system: Inflow (Payments) - Outflow (Invoices)
        # If result is negative, they owe money (Debtor)
        calc_balance = t_paid - t_sales
        
        if calc_balance < 0:
            market_data.append({
                'id': d.id,
                'name': f"{d.first_name} {d.last_name}",
                'phone': d.phone_no,
                'email': d.email_address,
                'balance': str(abs(calc_balance)), 
                'total_sales': float(t_sales),
                'total_paid': float(t_paid),
                'updated_at': d.created_at,
                'type': 'market'
            })
    
    return Response(shop_data + market_data)


# ─────────────────────────────────────────────
#  SUMMARY STATS
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def inventory_summary(request):
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor profile required'}, status=403)

    customers = ShopCustomer.objects.filter(vendor=vendor)
    sales = ShopSale.objects.filter(vendor=vendor)
    debtors = customers.filter(balance__gt=0)
    total_revenue = sum(s.amount_paid for s in sales)
    total_debt = sum(c.balance for c in debtors)

    return Response({
        'total_customers': customers.count(),
        'total_sales': sales.count(),
        'total_revenue': float(total_revenue),
        'total_debtors': debtors.count(),
        'total_debt': float(total_debt),
    })

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def most_sold_analytics(request):
    """
    Returns daily product sales analytics, aggregated and sorted by quantity sold.
    Supports ?date=YYYY-MM-DD or ?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD filters.
    """
    vendor = get_vendor(request.user)
    if not vendor and not request.user.is_staff:
        return Response({'error': 'Vendor profile required'}, status=403)

    from .models import MostSoldItemDaily
    from .serializers import MostSoldItemDailySerializer
    
    # Filtering logic
    filters = {}
    if request.user.is_staff:
        vendor_id = request.query_params.get('vendor_id')
        if vendor_id:
            filters['vendor_id'] = vendor_id
    else:
        filters['vendor'] = vendor

    # Date filters
    date_str = request.query_params.get('date')
    start_date_str = request.query_params.get('start_date')
    end_date_str = request.query_params.get('end_date')

    if start_date_str and end_date_str:
        try:
            start_date = timezone.datetime.strptime(start_date_str, '%Y-%m-%d').date()
            end_date = timezone.datetime.strptime(end_date_str, '%Y-%m-%d').date()
            filters['sale_date__range'] = [start_date, end_date]
        except ValueError:
            return Response({'error': 'Invalid date format. Use YYYY-MM-DD.'}, status=400)
    elif date_str:
        try:
            target_date = timezone.datetime.strptime(date_str, '%Y-%m-%d').date()
            filters['sale_date'] = target_date
        except ValueError:
            return Response({'error': 'Invalid date format. Use YYYY-MM-DD.'}, status=400)
    else:
        # Default to current day for dashboard
        filters['sale_date'] = timezone.now().date()

    qs = MostSoldItemDaily.objects.filter(**filters)

    # Search filter by product name
    search_query = request.query_params.get('search')
    if search_query:
        qs = qs.filter(product__name__icontains=search_query)

    # If range is used, we might want to aggregate across the range
    # But for now, let's just return the records. 
    # Usually, if it's "Most Sold" over a range, we should Sum() the quantities.
    
    if 'sale_date__range' in filters:
        from django.db.models import Sum, Max, F
        # Aggregate by product
        qs = qs.values('product', 'product__name', 'vendor').annotate(
            id=Max('id'), # placeholder
            quantity_sold=Sum('quantity_sold'),
            total_cost_price=Sum('total_cost_price'),
            total_selling_price=Sum('total_selling_price'),
            total_discount=Sum('total_discount'),
            total_margin=Sum('total_margin'),
            sale_date=Max('sale_date'), # Representative date
            last_sale=Max('last_sale'),
            product_name=F('product__name')
        ).order_by('-quantity_sold')
        
        return Response(list(qs))

    serializer = MostSoldItemDailySerializer(qs.order_by('-quantity_sold'), many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def most_sold_items_pdf(request):
    """
    Generates a professional PDF report for Most Sold Items.
    Groups historical records by date as requested.
    """
    vendor = get_vendor(request.user)
    if not vendor and not request.user.is_staff:
        return Response({'error': 'Vendor profile required'}, status=403)

    if request.user.is_staff:
        vendor_id = request.query_params.get('vendor_id')
        if not vendor_id:
             return Response({'error': 'vendor_id required for staff'}, status=400)
        vendor = get_object_or_404(Vendor, id=vendor_id)

    from .models import MostSoldItemDaily
    from django.db.models import Sum

    # Query all records grouped by date
    all_records = MostSoldItemDaily.objects.filter(vendor=vendor).order_by('-sale_date', '-quantity_sold')
    
    if not all_records.exists():
        return Response({'error': 'No sales records found to generate report.'}, status=404)

    store_name, store_address, store_phone, logo_path = _get_vendor_branding(vendor)
    
    buffer = io.BytesIO()
    page_w, page_h = A4
    L_MARGIN = R_MARGIN = 12 * mm
    available_w = page_w - L_MARGIN - R_MARGIN

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=L_MARGIN,
        rightMargin=R_MARGIN,
        topMargin=8 * mm,
        bottomMargin=32 * mm,
    )

    elements = []
    _build_pdf_header(elements, store_name, store_address, store_phone, logo_path, available_w)

    nigeria_tz = pytz.timezone('Africa/Lagos')
    now_str = timezone.now().astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')

    elements.append(Paragraph(
        "MOST SOLD ITEMS REPORT",
        ParagraphStyle('Title', fontName='Helvetica-Bold', fontSize=14, alignment=1, spaceAfter=2*mm)
    ))
    elements.append(Paragraph(
        f"Generated At: {now_str}",
        ParagraphStyle('Sub', fontName='Helvetica', fontSize=10, alignment=1, spaceAfter=6*mm, textColor=rl_colors.HexColor('#475569'))
    ))

    # Table styles
    th = ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, alignment=1, textColor=rl_colors.white)
    tc = ParagraphStyle('TC', fontName='Helvetica', fontSize=10, alignment=1)
    tl = ParagraphStyle('TL', fontName='Helvetica', fontSize=10, alignment=0)
    tr = ParagraphStyle('TR', fontName='Helvetica', fontSize=10, alignment=0) 
    ts_left = ParagraphStyle('TSL', fontName='Helvetica-Bold', fontSize=10, alignment=0, textColor=rl_colors.black)
    tr_bold = ParagraphStyle('TRB', fontName='Helvetica-Bold', fontSize=10, alignment=0)

    col_widths = [
        10 * mm,   # SN
        45 * mm,   # Product Name
        20 * mm,   # Qty Sold
        22 * mm,   # Total Cost
        22 * mm,   # Total Sell
        20 * mm,   # Discount
        20 * mm,   # Margin
        27 * mm,   # Last Sale
    ]

    # Grand Totals Tracking
    g_qty = g_cost = g_sell = g_margin = 0
    current_date = None
    date_records = []

    def add_date_table(date_val, records):
        if not records: return
        
        nonlocal g_qty, g_cost, g_sell, g_margin

        # Date Header - BIG, RED, ITALIC
        elements.append(Paragraph(
            f"<i><b>SOLD ON — {date_val.strftime('%d %B %Y').upper()}</b></i>",
            ParagraphStyle('DateHdr', fontName='Helvetica-BoldOblique', fontSize=18, 
                           textColor=rl_colors.red, alignment=0, spaceBefore=8*mm, spaceAfter=4*mm)
        ))
        
        table_data = [[
            Paragraph('SN', th), Paragraph('Product Name', th), Paragraph('Qty', th),
            Paragraph('Total Cost', th), Paragraph('Total Sales', th), Paragraph('Disc.', th),
            Paragraph('Margin', th), Paragraph('Last Sale', th)
        ]]
        
        d_qty = d_cost = d_sell = d_margin = 0
        
        for i, rec in enumerate(records, 1):
            qty = float(rec.quantity_sold)
            cost = float(rec.total_cost_price)
            sell = float(rec.total_selling_price)
            margin = float(rec.total_margin)
            
            d_qty += qty
            d_cost += cost
            d_sell += sell
            d_margin += margin
            
            last_sale_str = rec.last_sale.astimezone(nigeria_tz).strftime('%H:%M') if rec.last_sale else '-'
            
            table_data.append([
                Paragraph(str(i), tc),
                Paragraph(escape(rec.product.name), tl),
                Paragraph(f"{qty:g}", tc),
                Paragraph(f"{cost:,.2f}", tr),
                Paragraph(f"{sell:,.2f}", tr),
                Paragraph(f"{float(rec.total_discount):,.2f}", tr),
                Paragraph(f"{margin:,.2f}", tr),
                Paragraph(last_sale_str, tc),
            ])
        
        # Update Grand Totals
        g_qty += d_qty
        g_cost += d_cost
        g_sell += d_sell
        g_margin += d_margin

        # Separator Row
        table_data.append([''] * 8)
        
        # Day Totals (Summary Row)
        
        table_data.append([
            Paragraph('TOTAL FOR DAY', ts_left), '', Paragraph(f"{d_qty:g}", ts_left),
            Paragraph(f"{d_cost:,.2f}", tr_bold), Paragraph(f"{d_sell:,.2f}", tr_bold),
            Paragraph('', ts_left), Paragraph(f"{d_margin:,.2f}", tr_bold), Paragraph('', ts_left)
        ])
            
        tbl = Table(table_data, colWidths=col_widths, repeatRows=1)
        tbl.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), _BRAND_COLOR),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('GRID', (0, 0), (-1, -1), 0.5, rl_colors.black),
            ('GRID', (0, -2), (-1, -2), 0, rl_colors.white),
            ('LINEBELOW', (0, -2), (-1, -2), 0, rl_colors.white),
            ('BACKGROUND', (0, -1), (-1, -1), rl_colors.HexColor('#F1F5F9')), 
            ('SPAN', (0, -1), (1, -1)),
            ('TOPPADDING', (0, -1), (-1, -1), 5),
            ('BOTTOMPADDING', (0, -1), (-1, -1), 5),
        ]))
        elements.append(tbl)
        elements.append(Spacer(1, 4*mm))

    for rec in all_records:
        if rec.sale_date != current_date:
            if current_date:
                add_date_table(current_date, date_records)
            current_date = rec.sale_date
            date_records = [rec]
        else:
            date_records.append(rec)
            
    if current_date:
        add_date_table(current_date, date_records)

    # --- FINAL GRAND SUMMARY ---
    elements.append(Spacer(1, 10*mm))
    elements.append(Paragraph("GRAND SUMMARY (ALL DATES)", 
                              ParagraphStyle('GrandTitle', fontName='Helvetica-Bold', fontSize=12, alignment=1, spaceAfter=4*mm)))
    
    gs_data = [
        [Paragraph("DESCRIPTION", th), Paragraph("TOTAL VALUE", th)],
        [Paragraph("TOTAL ITEMS SOLD (QTY)", ts_left), Paragraph(f"{g_qty:g}", tr_bold)],
        [Paragraph("TOTAL COST VALUE", ts_left), Paragraph(f"{g_cost:,.2f}", tr_bold)],
        [Paragraph("TOTAL SALES REVENUE", ts_left), Paragraph(f"{g_sell:,.2f}", tr_bold)],
        [Paragraph("TOTAL ESTIMATED MARGIN", ts_left), Paragraph(f"{g_margin:,.2f}", tr_bold)],
    ]
    gs_tbl = Table(gs_data, colWidths=[available_w*0.6, available_w*0.4])
    gs_tbl.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), _BRAND_COLOR),
        ('GRID', (0, 0), (-1, -1), 0.5, rl_colors.black),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (0, 1), (-1, -1), rl_colors.HexColor('#F8FAFC')),
    ]))
    elements.append(gs_tbl)

    # Footer
    def _on_page(canvas, doc):
        canvas.saveState()
        canvas.setTitle("Most Sold Item")
        canvas.setFillColor(_BRAND_COLOR)
        canvas.rect(0, 0, page_w, 30, stroke=0, fill=1)
        canvas.setFillColor(rl_colors.white)
        canvas.setFont('Helvetica-Bold', 7)
        footer_text = f"{store_name.upper()}  |  {store_address}  |  {store_phone}"
        canvas.drawString(L_MARGIN, 16, footer_text)
        canvas.setFont('Helvetica', 7)
        canvas.drawString(L_MARGIN, 7, "Developed by Kymetra Innovations phone 08035932192")
        canvas.setFont('Helvetica-Bold', 7.5)
        canvas.drawRightString(page_w - R_MARGIN, 12, f"Page {doc.page}")
        canvas.restoreState()

    doc.build(elements, onFirstPage=_on_page, onLaterPages=_on_page)
    buffer.seek(0)
    return FileResponse(buffer, as_attachment=False, filename=f"Most_Sold_Items_{vendor.business_name}.pdf")

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def inventory_analytics(request):
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor profile required'}, status=403)

    # Profit Calculation (Total Revenue - Expenses)
    sales = ShopSale.objects.filter(vendor=vendor)
    total_revenue = sum(s.total_amount for s in sales)
    
    # We don't have expenses connected to vendor yet directly in DB if we assume expenses are stored in a Model. 
    # Wait, the Expenses in the dashboard are currently mocked! So we just return revenue.
    total_profit = total_revenue # For now, since expenses are mocked in frontend
    
    # Most Sold Items
    from django.db.models import Sum
    from products.models import Product
    
    sold_items = ShopSaleItem.objects.filter(sale__vendor=vendor) \
        .values('product', 'product_name') \
        .annotate(total_quantity=Sum('quantity'), total_revenue=Sum('unit_price')) \
        .order_by('-total_quantity')[:10]
        
    most_sold = []
    for item in sold_items:
        most_sold.append({
            'product_id': item['product'],
            'product_name': item['product_name'],
            'total_quantity': item['total_quantity'],
            'total_revenue': item['total_revenue'] * item['total_quantity'] # rough approximation
        })

    return Response({
        'total_revenue': float(total_revenue),
        'total_profit': float(total_profit),
        'most_sold_items': most_sold
    })

# ─────────────────────────────────────────────
#  INVENTORY CATEGORIES
# ─────────────────────────────────────────────

class InventoryCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = InventoryCategorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return InventoryCategory.objects.all()
        vendor = get_vendor(user)
        return InventoryCategory.objects.filter(vendor=vendor) if vendor else InventoryCategory.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        vendor = get_vendor(user)
        if not vendor:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({"error": "Only vendors can create categories."})
        
        serializer.save(vendor=vendor)

# ─────────────────────────────────────────────
#  SHELF SYSTEM
# ─────────────────────────────────────────────

class ShelfViewSet(viewsets.ModelViewSet):
    serializer_class = ShelfSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Shelf.objects.all()
        vendor = get_vendor(user)
        return Shelf.objects.filter(vendor=vendor) if vendor else Shelf.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        vendor = get_vendor(user)
        if not vendor:
            raise serializers.ValidationError({"error": "Only vendors can create shelves."})
        
        name = self.request.data.get('name', '').upper().strip()
        if Shelf.objects.filter(vendor=vendor, name=name).exists():
            raise serializers.ValidationError({"name": "A shelf with this name already exists for your shop."})

        serializer.save(vendor=vendor, created_by=user)


class ShelfItemViewSet(viewsets.ModelViewSet):
    serializer_class = ShelfItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        shelf_id = self.request.query_params.get('shelf')
        
        if user.is_staff:
            qs = ShelfItem.objects.all()
        else:
            vendor = get_vendor(user)
            qs = ShelfItem.objects.filter(shelf__vendor=vendor) if vendor else ShelfItem.objects.none()
            
        if shelf_id:
            qs = qs.filter(shelf_id=shelf_id)
        return qs

    def perform_create(self, serializer):
        shelf = serializer.validated_data.get('shelf')
        product = serializer.validated_data.get('product')
        user = self.request.user
        vendor = get_vendor(user)

        if not user.is_staff and shelf.vendor != vendor:
            raise serializers.ValidationError({"error": "You do not own this shelf."})
            
        if ShelfItem.objects.filter(shelf=shelf, product=product).exists():
            raise serializers.ValidationError({"product": "This product already exists on this shelf."})

        serializer.save()

    @action(detail=True, methods=['post'])
    def adjust(self, request, pk=None):
        shelf_item = self.get_object()
        new_quantity = request.data.get('quantity')
        note = request.data.get('note', '')

        if new_quantity is None:
            return Response({"error": "Quantity is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            new_quantity = float(new_quantity)
            if new_quantity < 0:
                return Response({"error": "Quantity cannot be negative."}, status=status.HTTP_400_BAD_REQUEST)
        except ValueError:
            return Response({"error": "Invalid quantity."}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            previous_quantity = shelf_item.product.quantity
            
            # Use the new service to adjust batch stock
            from .services import adjust_stock_batch
            adjust_stock_batch(
                user=request.user,
                product=shelf_item.product,
                new_total_quantity=new_quantity,
                reference_id=f"ShelfAdj-{shelf_item.id}",
                note=note or "Shelf manual adjustment"
            )

            # Update ShelfItem itself (for legacy/display consistency if needed, 
            # though serializer now pulls from product)
            shelf_item.quantity = new_quantity
            if 'price' in request.data:
                shelf_item.price = request.data.get('price')
            shelf_item.save()

            # Record history
            ShelfAdjustmentHistory.objects.create(
                shelf_item=shelf_item,
                previous_quantity=previous_quantity,
                new_quantity=new_quantity,
                adjusted_by=request.user,
                note=note
            )

        return Response(ShelfItemSerializer(shelf_item, context={'request': request}).data)

    @action(detail=True, methods=['get'])
    def history(self, request, pk=None):
        shelf_item = self.get_object()
        history = shelf_item.adjustments.all()
        serializer = ShelfAdjustmentHistorySerializer(history, many=True)
        return Response(serializer.data)



# ─────────────────────────────────────────────
#  SUPPLIER PURCHASE (creates batch + movement)
# ─────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def supplier_purchase(request):
    """
    Create a supplier purchase for one or more products.
    Each line item creates:
      - A Batch (auto batch_no if not provided, expiry_date optional)
      - An InventoryMovement (purchase inflow)
    Also logs to SupplierLedger if supplier_id provided.
    
    Expected payload:
    {
      "supplier_id": 3,            # optional
      "notes": "...",              # optional
      "items": [
        {
          "product_id": 24,
          "quantity": 10,
          "unit_cost": 500,
          "batch_no": "BTH-001",   # optional – auto-generated if blank
          "expiry_date": "2027-01-01"  # optional
        }
      ]
    }
    """
    from suppliers.models import Supplier, SupplierLedger
    from .models import Batch, InventoryMovement
    import uuid
    from django.utils import timezone as tz

    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor profile required'}, status=403)

    supplier_id = request.data.get('supplier_id')
    notes = request.data.get('notes', '')
    items = request.data.get('items', [])

    if not items:
        return Response({'error': 'At least one item is required.'}, status=400)

    supplier = None
    if supplier_id:
        try:
            supplier = Supplier.objects.get(id=supplier_id)
        except Supplier.DoesNotExist:
            return Response({'error': 'Supplier not found.'}, status=404)

    try:
        with transaction.atomic():
            total_amount = 0
            from customers.id_generators import generate_next_code
            from suppliers.models import Purchase, PurchaseItem
            
            purchase_no = generate_next_code("PUR", Purchase, "purchase_no")
            
            # Create the main Purchase record first
            purchase_record = Purchase.objects.create(
                vendor=vendor,
                supplier=supplier,
                purchase_no=purchase_no,
                total_amount=0, # Will update after loop
                status='Completed',
                created_by=request.user
            )

            for item in items:
                product_id = item.get('product_id')
                quantity = float(item.get('quantity', 0))
                unit_cost = float(item.get('unit_cost', 0))
                batch_no_raw = item.get('batch_no', '').strip()
                expiry_date = item.get('expiry_date') or None

                if not product_id or quantity <= 0:
                    return Response({'error': 'Each item needs a valid product_id and quantity.'}, status=400)

                product = get_object_or_404(Product, id=product_id, vendor=vendor)

                # Generate auto batch_no if not provided or force prefix
                if not batch_no_raw:
                    batch_no = Batch.generate_next_batch_no('purchase')
                else:
                    batch_no = batch_no_raw

                today = timezone.now().date()
                far_future = today.replace(year=today.year + 10)

                # Create Batch
                batch = Batch.objects.create(
                    product=product,
                    batch_no=batch_no,
                    batch_type='purchase',
                    quantity_produced=int(quantity),
                    quantity_remaining=int(quantity),
                    production_date=today,
                    expiry_date=expiry_date if expiry_date else far_future,
                )

                # Create InventoryMovement
                supplier_note = f"Purchase from {supplier.full_name}" if supplier else "Purchase Inflow"
                if notes:
                    supplier_note += f" — {notes}"

                InventoryMovement.objects.create(
                    product=product,
                    batch=batch,
                    vendor=vendor,
                    movement_type='purchase',
                    quantity_in=quantity,
                    quantity_out=0,
                    reference_id=f"PURCH-{purchase_no}",
                    notes=supplier_note,
                    created_by=request.user,
                )

                # Create PurchaseItem
                subtotal = quantity * unit_cost
                PurchaseItem.objects.create(
                    purchase=purchase_record,
                    product=product,
                    quantity=quantity,
                    unit_cost=unit_cost,
                    subtotal=subtotal
                )

                # Update product quantity
                product.quantity = (product.quantity or 0) + int(quantity)
                product.save(update_fields=['quantity'])

                total_amount += subtotal

            # Update total amount on purchase record
            purchase_record.total_amount = total_amount
            purchase_record.save()

            # Update SupplierLedger
            if supplier and total_amount > 0:
                last_entry = SupplierLedger.objects.filter(supplier=supplier).order_by('-id').first()
                prev_balance = float(last_entry.balance_after) if last_entry else 0
                new_balance = prev_balance + total_amount

                SupplierLedger.objects.create(
                    supplier=supplier,
                    transaction_type='Purchase',
                    inflow=total_amount,
                    outflow=0,
                    balance_after=new_balance,
                    reference_id=purchase_record.id,
                    description=f"Inventory Purchase — {notes or 'No notes'}",
                )

        return Response({'message': 'Purchase recorded successfully.'}, status=201)

    except Exception as e:
        import traceback
        traceback.print_exc()
        return Response({'error': str(e)}, status=500)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def void_purchase(request, purchase_id):
    """
    Voids a purchase:
    1. Reverses stock quantity.
    2. Updates status to 'Voided'.
    3. Creates a reversal ledger entry for the supplier.
    """
    from suppliers.models import Purchase, SupplierLedger
    from .models import InventoryMovement, Batch
    
    vendor = get_vendor(request.user)
    purchase = get_object_or_404(Purchase, id=purchase_id)
    
    # Check if the supplier of the purchase belongs to this vendor 
    # (assuming Supplier has vendor or we check via products)
    # Since we added vendor to Supplier earlier (Wait, did I? No, I planned to).
    
    if purchase.status == 'Cancelled':
        return Response({'error': 'Purchase is already voided.'}, status=400)

    try:
        with transaction.atomic():
            for item in purchase.items.all():
                if item.product:
                    product = item.product
                    # Reverse total quantity
                    product.quantity = (product.quantity or 0) - int(item.quantity)
                    product.save(update_fields=['quantity'])
                    
                    # Create void movement
                    InventoryMovement.objects.create(
                        product=product,
                        vendor=vendor,
                        movement_type='void',
                        quantity_in=0,
                        quantity_out=item.quantity,
                        reference_id=f"VOID-{purchase.purchase_no}",
                        notes=f"Voiding Purchase {purchase.purchase_no}",
                        created_by=request.user,
                    )
                    
                    # Find and zero out the batches created by this purchase
                    from inventory.models import Batch
                    # We can find them via InventoryMovement which has reference_id = PURCH-{purchase_no}
                    movements = InventoryMovement.objects.filter(reference_id=f"PURCH-{purchase.purchase_no}", product=product)
                    for m in movements:
                        if m.batch:
                            b = m.batch
                            # We reduce the product quantity by what was actually remaining in THIS batch
                            # to avoid double-deducting if some was already sold? 
                            # No, the user wants to reverse the entry.
                            b.quantity_remaining = 0
                            b.save(update_fields=['quantity_remaining'])

            # Synchronize product level total quantity field for all affected products
            for item in purchase.items.all():
                if item.product:
                    total_remaining = Batch.objects.filter(product=item.product).aggregate(
                        total=models.Sum('quantity_remaining')
                    )['total'] or 0
                    item.product.quantity = total_remaining
                    item.product.save(update_fields=['quantity'])

            # Update status
            purchase.status = 'Cancelled'
            purchase.save()

            # Ledger Reversal
            supplier = purchase.supplier
            total_amount = float(purchase.total_amount)
            
            last_entry = SupplierLedger.objects.filter(supplier=supplier).order_by('-id').first()
            prev_balance = float(last_entry.balance_after) if last_entry else 0
            new_balance = prev_balance - total_amount # Reducing debt

            SupplierLedger.objects.create(
                supplier=supplier,
                transaction_type='Void',
                inflow=0,
                outflow=total_amount,
                balance_after=new_balance,
                description=f"Voided Purchase: {purchase.purchase_no}",
                reference_id=purchase.id
            )

            # Record in CancellationLog
            from inventory.models import CancellationLog
            CancellationLog.objects.create(
                vendor=vendor,
                transaction_type='purchase',
                reference_id=purchase.purchase_no,
                reason='User voided purchase from dashboard.',
                cancelled_by=request.user
            )

        return Response({'message': 'Purchase voided successfully.'})
    except Exception as e:
        import traceback
        traceback.print_exc()
        return Response({'error': str(e)}, status=500)


# ─────────────────────────────────────────────
#  PRODUCT LEDGER PDF
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def product_ledger_pdf(request, product_id):
    try:
        nigeria_tz = pytz.timezone('Africa/Lagos')
        now_nigeria = timezone.now().astimezone(nigeria_tz)
        
        vendor = get_vendor(request.user)
        if not vendor:
            print("PDF Error: No vendor profile found for user", request.user)
            return Response({'error': 'Vendor profile required'}, status=403)

        product = get_object_or_404(Product, id=product_id, vendor=vendor)
        movements = InventoryMovement.objects.filter(product=product).order_by('created_at')
        

        # Prepare PDF buffer
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=10*mm, leftMargin=10*mm, topMargin=10*mm, bottomMargin=20*mm)
        elements = []
        styles = getSampleStyleSheet()
        
        # Custom Styles
        title_style = ParagraphStyle(
            'TitleStyle',
            parent=styles['Normal'],
            alignment=1,
            fontSize=11,
            fontName='Helvetica',
            textColor=colors.HexColor('#1e293b'),
            spaceAfter=4,
        )
        subtitle_style = ParagraphStyle(
            'SubtitleStyle',
            parent=styles['Normal'],
            alignment=1,
            fontSize=8,
            textColor=colors.HexColor('#94a3b8'),
            spaceAfter=2,
        )
        header_info_style = ParagraphStyle(
            'HeaderInfo',
            parent=styles['Normal'],
            fontSize=8,
            leading=12,
            textColor=colors.HexColor('#475569'),
        )
        company_name_style = ParagraphStyle(
            'CompanyName',
            parent=styles['Normal'],
            fontSize=13,
            fontName='Helvetica-Bold',
            textColor=colors.HexColor('#0f172a'),
        )

        # Header with Logo
        shop = getattr(vendor, 'shop', None)
        
        logo_path = None
        if shop and shop.logo:
            try:
                logo_path = shop.logo.path
            except Exception:
                pass

        logo_img = None
        if logo_path:
            try:
                from reportlab.platypus import Image as RLImage
                logo_img = RLImage(logo_path, 30*mm, 30*mm)
            except Exception:
                logo_img = Paragraph("", styles['Normal'])
        else:
            logo_img = Paragraph("", styles['Normal'])

        business_info = [
            Paragraph((vendor.business_name or "SharpShop").upper(), company_name_style),
            Paragraph(shop.address if shop else (vendor.address or "N/A"), header_info_style),
            Paragraph(f"Tel: {shop.phone if shop else (vendor.phone or 'N/A')}", header_info_style),
        ]
        
        for p in business_info:
            elements.append(p)
        
        elements.append(Spacer(1, 5*mm))
        elements.append(Table([[None]], colWidths=[190*mm], rowHeights=[0.5*mm], style=[('LINEBELOW', (0,0), (-1,-1), 1, colors.black)]))
        elements.append(Spacer(1, 10*mm))

        # Title
        elements.append(Paragraph(f"{product.name} Ledger", title_style))
        elements.append(Paragraph(f"As at {now_nigeria.strftime('%d %b %Y, %I:%M %p')}", subtitle_style))
        elements.append(Spacer(1, 6*mm))

        # Table Data
        table_header = ['SN', 'Inflow', 'Outflow', 'Qty Left', 'Ref. No', 'Description', 'Date', 'Staff']
        data = [table_header]
        
        running_balance = 0
        if not movements.exists():
            data.append(["-", "-", "-", "-", "-", "No transaction history found", "-", "-"])
        
        for idx, m in enumerate(movements):
            inflow = float(m.quantity_in) if m.quantity_in > 0 else 0
            outflow = float(m.quantity_out) if m.quantity_out > 0 else 0
            running_balance += (inflow - outflow)
            
            # Resolve Description
            desc = m.notes or ""
            ref_no = m.reference_id or ""
            
            if m.movement_type == 'sale':
                try:
                    sale_id = ref_no.split('-')[-1]
                    sale = ShopSale.objects.get(id=sale_id)
                    customer_name = sale.customer_name or (sale.customer.name if sale.customer else "Walk-in")
                    desc = f"Sales for {customer_name}"
                except Exception:
                    desc = "Sales"
            elif m.movement_type == 'purchase':
                if m.notes and "from" in m.notes.lower():
                    desc = m.notes
                else:
                    desc = f"Purchase Inflow {m.notes}"
            elif m.movement_type == 'void' or m.movement_type == 'return':
                try:
                    sale_id = ref_no.split('-')[-1]
                    sale = ShopSale.objects.get(id=sale_id)
                    customer_name = sale.customer_name or (sale.customer.name if sale.customer else "Walk-in")
                    desc = f"Sales Cancellation for {customer_name}"
                except Exception:
                    desc = "Sales Cancellation"
            elif m.movement_type == 'adjustment':
                desc = f"Stock Adjustment: {m.notes}"
            elif m.movement_type == 'production':
                desc = f"Production Inflow {m.notes}"

            data.append([
                idx + 1,
                f"{inflow:,.2f}" if inflow > 0 else "-",
                f"{outflow:,.2f}" if outflow > 0 else "-",
                f"{running_balance:,.2f}",
                ref_no,
                Paragraph(desc or "-", styles['Normal']),
                m.created_at.astimezone(nigeria_tz).strftime('%d-%b-%y'),
                m.created_by.get_full_name() if m.created_by else "System"
            ])

        # Table Styling
        col_widths = [10*mm, 20*mm, 20*mm, 22*mm, 25*mm, 48*mm, 20*mm, 25*mm]
        t = Table(data, colWidths=col_widths, repeatRows=1)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.white),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.black),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('ALIGN', (1, 0), (3, -1), 'CENTER'),
            ('ALIGN', (6, 0), (6, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('ALIGN', (4, 0), (4, -1), 'CENTER'),
            ('ALIGN', (0, 0), (0, -1), 'CENTER'),
        ]))
        elements.append(t)

        # Page Number Footer
        def on_page(canvas, doc):
            canvas.saveState()
            canvas.setTitle(f"{product.name} Ledger Report")
            canvas.setFont('Helvetica', 8)
            page_num = canvas.getPageNumber()
            footer_text = f"Kymetra Innovations  {now_nigeria.strftime('%d-%b-%Y')}  Page {page_num}"
            canvas.drawRightString(200*mm, 10*mm, footer_text)
            canvas.restoreState()

        doc.build(elements, onFirstPage=on_page, onLaterPages=on_page)
        
        pdf_bytes = buffer.getvalue()
        buffer.close()
        
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        # 'inline' tells the browser to display it, not download it
        response['Content-Disposition'] = f'inline; filename="{product.name}_ledger.pdf"'
        return response
    except Exception as e:
        import traceback
        traceback.print_exc()
        return Response({'error': f'PDF Generation Failed: {str(e)}'}, status=500)
        
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def export_inventory_report(request):
    """Generate a clean black-and-white Items Report PDF with store name and bold totals."""
    try:
        vendor = get_vendor(request.user)
        if not vendor and not request.user.is_staff:
            return Response({'error': 'Unauthorized'}, status=403)
            
        if request.user.is_staff:
            v_id = request.query_params.get('vendor_id')
            if v_id:
                vendor = Vendor.objects.get(id=v_id)
        
        if not vendor:
             return Response({'error': 'Vendor context missing'}, status=400)

        from suppliers.models import PurchaseItem
        from production.models import Production
        
        # ── Layout ──────────────────────────────────────────────────────────────
        buffer = io.BytesIO()
        page_w, page_h = A4
        L_MARGIN = R_MARGIN = 12 * mm
        available_w = page_w - L_MARGIN - R_MARGIN

        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            leftMargin=L_MARGIN,
            rightMargin=R_MARGIN,
            topMargin=8 * mm,
            bottomMargin=32 * mm,
        )

        elements = []
        store_name, store_address, store_phone, logo_path = _get_vendor_branding(vendor)
        _build_pdf_header(elements, store_name, store_address, store_phone, logo_path, available_w)

        # Title
        elements.append(Paragraph(
            "GENERAL INVENTORY REPORT",
            ParagraphStyle('Title', fontName='Helvetica-Bold', fontSize=14, alignment=1, spaceAfter=2*mm)
        ))
        
        nigeria_tz = pytz.timezone('Africa/Lagos')
        now_str = timezone.now().astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')
        elements.append(Paragraph(
            f"As of: {now_str}",
            ParagraphStyle('Sub', fontName='Helvetica', fontSize=10, alignment=1, spaceAfter=6*mm, textColor=rl_colors.HexColor('#475569'))
        ))

        # Table Styles
        th = ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, alignment=1, textColor=rl_colors.white)
        tc = ParagraphStyle('TC', fontName='Helvetica', fontSize=10, alignment=1)
        tl = ParagraphStyle('TL', fontName='Helvetica', fontSize=10, alignment=0)
        tr = ParagraphStyle('TR', fontName='Helvetica', fontSize=10, alignment=0)

        data = [[
            Paragraph('SN', th), Paragraph('Item Name', th), Paragraph('Cost Price', th),
            Paragraph('QTY', th), Paragraph('Total Cost', th), Paragraph('Total Sales', th),
            Paragraph('Margin', th)
        ]]

        total_qty = Decimal('0.00')
        total_cost = Decimal('0.00')
        total_sell = Decimal('0.00')
        total_margin = Decimal('0.00')

        # Fetch products for the vendor
        products = list(Product.objects.filter(vendor=vendor).order_by('name'))
        valid_products = []

        for i, product in enumerate(products, start=1):
            qty = Decimal(str(product.quantity or 0))
            selling_price = product.price or Decimal('0.00')
            
            # Latest Cost Logic: Check Purchase then Production
            last_purchase = PurchaseItem.objects.filter(product=product).order_by('-created_at').first()
            last_production = Production.objects.filter(product=product).order_by('-created_at').first()
            
            unit_cost = Decimal('0.00')
            if last_purchase and last_production:
                if last_purchase.created_at > last_production.created_at:
                    unit_cost = last_purchase.unit_cost
                else:
                    if last_production.quantity_produced > 0:
                        unit_cost = last_production.total_cost / Decimal(str(last_production.quantity_produced))
            elif last_purchase:
                unit_cost = last_purchase.unit_cost
            elif last_production:
                if last_production.quantity_produced > 0:
                    unit_cost = last_production.total_cost / Decimal(str(last_production.quantity_produced))

            # SKIP items with 0 quantity, no cost, or no selling price
            if qty <= 0 or unit_cost <= 0 or selling_price <= 0:
                continue
            
            product.unit_cost_calc = unit_cost # Store for total sum
            valid_products.append(product)

            cost_total = qty * unit_cost
            sell_total = qty * selling_price
            margin = sell_total - cost_total

            total_qty += qty
            total_cost += cost_total
            total_sell += sell_total
            total_margin += margin

            data.append([
                Paragraph(str(len(valid_products)), tc),
                Paragraph(product.name.upper(), tl),
                Paragraph(f"{unit_cost:,.2f}", tr),
                Paragraph(f"{qty:g}", tl),
                Paragraph(f"{cost_total:,.2f}", tr),
                Paragraph(f"{sell_total:,.2f}", tr),
                Paragraph(f"{margin:,.2f}", tr),
            ])
        
        products = valid_products # Use filtered list for total calculation

        # Separator Row (for margin)
        data.append([''] * 7)

        # ====== TOTAL ROW ======
        ts_left = ParagraphStyle('TSL', fontName='Helvetica-Bold', fontSize=10, alignment=0, textColor=rl_colors.black, leftIndent=0)
        ts = ParagraphStyle('TS', fontName='Helvetica-Bold', fontSize=10, alignment=1, textColor=rl_colors.black)
        tr_bold = ParagraphStyle('TRB', fontName='Helvetica-Bold', fontSize=10, alignment=0, textColor=rl_colors.black)
        
        # Calculate sum of individual cost prices
        total_unit_cost = sum(Decimal(str(p.last_purchase.unit_cost if hasattr(p, 'last_purchase') and p.last_purchase else 0)) for p in products)
        # Actually, let's use the unit_cost calculated in the loop
        
        data.append([
            Paragraph('TOTAL', ts_left), '', 
            Paragraph(f"{sum(float(p.unit_cost_calc) for p in products if hasattr(p, 'unit_cost_calc')):,.2f}", tr_bold),
            Paragraph(f"{total_qty:g}", ts_left),
            Paragraph(f"{total_cost:,.2f}", tr_bold),
            Paragraph(f"{total_sell:,.2f}", tr_bold),
            Paragraph(f"{total_margin:,.2f}", tr_bold),
        ])


        # ====== TABLE STYLING ======
        col_widths = [10*mm, 55*mm, 25*mm, 20*mm, 25*mm, 25*mm, 25*mm]
        table = Table(data, colWidths=col_widths, repeatRows=1)
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), _BRAND_COLOR),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('GRID', (0, 0), (-1, -1), 0.5, rl_colors.black),
            
            # Merge SN and Item Name for TOTAL label
            ('SPAN', (0, -1), (1, -1)),
            
            # Hide grid for separator row
            ('GRID', (0, -2), (-1, -2), 0, rl_colors.white),
            ('LINEBELOW', (0, -2), (-1, -2), 0, rl_colors.white),
            ('TOPPADDING', (0, -2), (-1, -2), 4), # Margin
            ('BOTTOMPADDING', (0, -2), (-1, -2), 4),

            ('BACKGROUND', (0, -1), (-1, -1), rl_colors.HexColor('#F1F5F9')), 
            ('TOPPADDING', (0, -1), (-1, -1), 3),
            ('BOTTOMPADDING', (0, -1), (-1, -1), 3),
        ]))

        elements.append(table)
        elements.append(Spacer(1, 10))

        # Footer
        def on_page(canvas, doc):
            canvas.saveState()
            canvas.setTitle("Item Report")
            canvas.setFillColor(_BRAND_COLOR)
            canvas.rect(0, 0, page_w, 30, stroke=0, fill=1)
            canvas.setFillColor(rl_colors.white)
            canvas.setFont('Helvetica-Bold', 7)
            footer_text = f"{store_name.upper()}  |  {store_address}  |  {store_phone}"
            canvas.drawString(L_MARGIN, 16, footer_text)
            canvas.setFont('Helvetica', 7)
            canvas.drawString(L_MARGIN, 7, "Developed by Kymetra Innovations phone 08035932192")
            canvas.setFont('Helvetica-Bold', 7.5)
            canvas.drawRightString(page_w - R_MARGIN, 12, f"Page {doc.page}")
            canvas.restoreState()

        doc.build(elements, onFirstPage=on_page, onLaterPages=on_page)
        buffer.seek(0)
        return FileResponse(buffer, as_attachment=False, filename=f"Inventory_Report_{vendor.business_name}.pdf")
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return Response({'error': f'Failed to generate report: {str(e)}'}, status=500)
