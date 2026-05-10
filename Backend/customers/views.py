from rest_framework import generics, permissions, filters, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action, api_view, permission_classes
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema
from django.db.models import Sum, F
from django.db import transaction
from django.shortcuts import get_object_or_404

from .models import (
    Customer, CustomerLedger, CartSession, CartItem,
    Sale, SaleItem, TruckLoad, AccountType, Payment, PaymentMethod
)
from .serializers import (
    CustomerSerializer, CustomerLedgerSerializer,
    CartSessionSerializer, CartItemSerializer,
    SaleSerializer, SaleItemSerializer,
    TruckLoadSerializer, AccountTypeSerializer, PaymentSerializer,
    PaymentMethodSerializer, CustomerFullDetailSerializer
)

class PaymentMethodListView(generics.ListAPIView):
    queryset = PaymentMethod.objects.all()
    serializer_class = PaymentMethodSerializer
    permission_classes = [permissions.IsAuthenticated]

def get_vendor(user):
    return getattr(user, 'vendor_profile', None)

# ========================= CUSTOMER VIEWS =========================
@extend_schema(tags=['Customers'])
class CustomerListCreateView(generics.ListCreateAPIView):
    serializer_class = CustomerSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status']
    search_fields = ['first_name', 'last_name', 'customer_code', 'phone_no', 'email_address']
    ordering_fields = ['first_name', 'created_at', 'customer_code']
    ordering = ['-created_at']

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return Customer.objects.filter(vendor=vendor)
        return Customer.objects.none()

    def perform_create(self, serializer):
        vendor = get_vendor(self.request.user)
        serializer.save(vendor=vendor)


@extend_schema(tags=['Customers'])
class CustomerDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return CustomerFullDetailSerializer
        return CustomerSerializer

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return Customer.objects.filter(vendor=vendor)
        return Customer.objects.none()

    def perform_destroy(self, instance):
        # Block deletion if customer has any transaction history
        if instance.sales.exists() or instance.payments.exists() or instance.ledger.exists():
            from rest_framework.exceptions import ValidationError
            raise ValidationError({
                "detail": "This customer cannot be deleted because they have existing transaction records (orders or payments). Try deactivating them instead."
            })
        instance.delete()


@extend_schema(tags=['Customers'])
class CustomerLedgerView(generics.ListAPIView):
    serializer_class = CustomerLedgerSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        customer_id = self.kwargs['customer_id']
        vendor = get_vendor(self.request.user)
        # Ensure the customer belongs to the vendor
        if not Customer.objects.filter(id=customer_id, vendor=vendor).exists():
            return CustomerLedger.objects.none()
        return CustomerLedger.objects.filter(customer_id=customer_id).order_by('id')


# ========================= SALE VIEWS =========================
@extend_schema(tags=['Sales'])
class SaleListCreateView(generics.ListCreateAPIView):
    serializer_class = SaleSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'customer']
    search_fields = ['invoice_no', 'waybill_no', 'customer__first_name', 'customer__customer_code']
    ordering_fields = ['created_at', 'total_amount']
    ordering = ['-created_at']

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return Sale.objects.filter(vendor=vendor).exclude(status='Cancelled').select_related('customer', 'created_by')
        return Sale.objects.none()

    def perform_create(self, serializer):
        vendor = get_vendor(self.request.user)
        serializer.save(vendor=vendor, created_by=self.request.user)


@extend_schema(tags=['Sales'])
class SaleDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SaleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return Sale.objects.filter(vendor=vendor).select_related('customer', 'created_by')
        return Sale.objects.none()


@extend_schema(tags=['Sales'])
class SaleItemListCreateView(generics.ListCreateAPIView):
    serializer_class = SaleItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        sale_id = self.kwargs.get('sale_id')
        vendor = get_vendor(self.request.user)
        if sale_id:
            # Security check: ensure sale belongs to vendor
            if not Sale.objects.filter(id=sale_id, vendor=vendor).exists():
                return SaleItem.objects.none()
            return SaleItem.objects.filter(sale_id=sale_id)
        return SaleItem.objects.filter(sale__vendor=vendor)


# ========================= VOID SALE =========================
@extend_schema(tags=['Sales'])
@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def void_sale(request, sale_id):
    """
    Voids a sale:
    1. Reverses stock quantity back to inventory.
    2. Updates status to 'Cancelled'.
    3. Reverses ledger entry and payments if applicable.
    4. Creates a CancellationLog.
    """
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor profile required'}, status=403)
        
    sale = get_object_or_404(Sale, id=sale_id, vendor=vendor)
    
    if sale.status == 'Cancelled':
        return Response({'error': 'Sale is already cancelled.'}, status=400)

    try:
        with transaction.atomic():
            from inventory.models import InventoryMovement, Batch, CancellationLog
            
            # Reverse Inventory
            for item in sale.items.all():
                if item.product:
                    product = item.product
                    # Add quantity back
                    product.quantity = (product.quantity or 0) + int(item.quantity)
                    product.save(update_fields=['quantity'])
                    
                    # Create void movement
                    InventoryMovement.objects.create(
                        product=product,
                        vendor=vendor,
                        movement_type='void',
                        quantity_in=item.quantity,
                        quantity_out=0,
                        reference_id=f"VOID-{sale.invoice_no}",
                        notes=f"Voiding Sale {sale.invoice_no}",
                        created_by=request.user,
                    )
                    
                    # Add back to the latest batch
                    latest_batch = Batch.objects.filter(product=product).order_by('-created_at').first()
                    if latest_batch:
                        latest_batch.quantity_remaining += int(item.quantity)
                        latest_batch.save(update_fields=['quantity_remaining'])
            
            # Re-sync product total quantity just to be sure
            for item in sale.items.all():
                if item.product:
                    total_remaining = Batch.objects.filter(product=item.product).aggregate(
                        total=Sum('quantity_remaining')
                    )['total'] or 0
                    item.product.quantity = total_remaining
                    item.product.save(update_fields=['quantity'])

            # Update Sale Status
            sale.status = 'Cancelled'
            sale.save()

            # Reverse Ledger Entry
            customer = sale.customer
            total_amount = float(sale.total_amount)
            if customer and total_amount > 0:
                last_entry = CustomerLedger.objects.filter(customer=customer).order_by('-id').first()
                prev_balance = float(last_entry.balance_after) if last_entry else 0
                new_balance = prev_balance - total_amount # Reducing debt because sale is cancelled

                CustomerLedger.objects.create(
                    customer=customer,
                    transaction_type='Void',
                    inflow=total_amount, # Inflow offsets the outflow (debt) created by the sale
                    outflow=0,
                    balance_after=new_balance,
                    description=f"Voided Sale: {sale.invoice_no}",
                    reference_id=sale.id
                )
                
            # Log Cancellation
            CancellationLog.objects.create(
                vendor=vendor,
                transaction_type='sale',
                reference_id=sale.invoice_no,
                reason='User cancelled sale from dashboard.',
                cancelled_by=request.user
            )

        return Response({'message': 'Sale voided successfully.'})
    except Exception as e:
        import traceback
        traceback.print_exc()
        return Response({'error': str(e)}, status=500)


# ========================= PAYMENT VIEWS =========================
@extend_schema(tags=['Payments'])
class PaymentAccountListCreateView(generics.ListCreateAPIView):
    queryset = AccountType.objects.all()
    serializer_class = AccountTypeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return AccountType.objects.filter(vendor=vendor)
        return AccountType.objects.none()

    def perform_create(self, serializer):
        vendor = get_vendor(self.request.user)
        serializer.save(vendor=vendor)


@extend_schema(tags=['Payments'])
class PaymentAccountDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AccountTypeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return AccountType.objects.filter(vendor=vendor)
        return AccountType.objects.none()


@extend_schema(tags=['Payments'])
class PaymentListCreateView(generics.ListCreateAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['customer', 'account_type']
    search_fields = ['reference_no', 'customer__customer_code']
    ordering_fields = ['created_at', 'amount']
    ordering = ['-created_at']

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return Payment.objects.filter(vendor=vendor).select_related('customer', 'account_type')
        return Payment.objects.none()

    def perform_create(self, serializer):
        vendor = get_vendor(self.request.user)
        serializer.save(vendor=vendor, created_by=self.request.user)


@extend_schema(tags=['Payments'])
class PaymentDetailView(generics.RetrieveAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return Payment.objects.filter(vendor=vendor)
        return Payment.objects.none()


# ========================= TRUCK LOAD VIEWS =========================
@extend_schema(tags=['TruckLoads'])
class TruckLoadListCreateView(generics.ListCreateAPIView):
    serializer_class = TruckLoadSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'customer']
    search_fields = ['truck_no', 'driver_name']
    ordering_fields = ['created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return TruckLoad.objects.filter(customer__vendor=vendor).select_related('customer')
        return TruckLoad.objects.none()


@extend_schema(tags=['TruckLoads'])
class TruckLoadDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TruckLoadSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return TruckLoad.objects.filter(customer__vendor=vendor)
        return TruckLoad.objects.none()


# ========================= CART VIEWS =========================
@extend_schema(tags=['Cart'])
class CartSessionListCreateView(generics.ListCreateAPIView):
    serializer_class = CartSessionSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['status', 'customer']
    ordering = ['-created_at']

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return CartSession.objects.filter(vendor=vendor).select_related('customer', 'user').prefetch_related('items')
        return CartSession.objects.none()

    def perform_create(self, serializer):
        vendor = get_vendor(self.request.user)
        serializer.save(vendor=vendor)


@extend_schema(tags=['Cart'])
class CartSessionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CartSessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return CartSession.objects.filter(vendor=vendor)
        return CartSession.objects.none()

    def update(self, request, *args, **kwargs):
        # Add checkout logic: when status is changed to 'Checked Out', create a Sale
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        old_status = instance.status
        
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        
        updated_instance = self.get_object()
        
        if updated_instance.status == 'Checked Out' and old_status != 'Checked Out':
            self.create_sale_from_cart(updated_instance)
            
        return Response(serializer.data)

    def create_sale_from_cart(self, cart_session):
        with transaction.atomic():
            # Create Sale
            sale = Sale.objects.create(
                vendor=cart_session.vendor,
                customer=cart_session.customer,
                total_amount=0, # Will be calculated from items
                amount_paid=0,
                status='Confirmed',
                delivery_type=cart_session.delivery_type,
                delivery_amount=cart_session.delivery_amount,
                created_by=self.request.user
            )
            
            total_amount = 0
            for cart_item in cart_session.items.all():
                subtotal = cart_item.quantity * cart_item.product.price
                SaleItem.objects.create(
                    sale=sale,
                    product_id=cart_item.product,
                    quantity=cart_item.quantity,
                    unit_price=cart_item.product.price,
                    subtotal=subtotal
                )
                total_amount += subtotal
            
            sale.total_amount = total_amount
            # Calling save() will trigger the ledger and stock reduction logic in Sale.save()
            sale.save()
            return sale


@extend_schema(tags=['Cart'])
class CartItemListCreateView(generics.ListCreateAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        session_id = self.kwargs.get('session_id')
        vendor = get_vendor(self.request.user)
        if session_id:
            if not CartSession.objects.filter(id=session_id, vendor=vendor).exists():
                return CartItem.objects.none()
            return CartItem.objects.filter(cart_session_id=session_id)
        return CartItem.objects.filter(cart_session__vendor=vendor)


@extend_schema(tags=['Cart'])
class CartItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return CartItem.objects.filter(cart_session__vendor=vendor)
        return CartItem.objects.none()

# ========================= RECEIPT GENERATION =========================
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
import io
import textwrap
import os
from django.utils import timezone
from django.http import FileResponse

def format_currency(amount):
    is_negative = float(amount) < 0
    abs_amount = abs(float(amount))
    formatted = f"N{abs_amount:,.0f}"
    return f"-{formatted}" if is_negative else formatted

def draw_header_and_footer(c, vendor, title, reference_no, created_at, customer, method_name, staff_name, y, center_x, width):
    # 1. Logo
    logo_path = None
    try:
        if hasattr(vendor, 'shop') and vendor.shop.logo:
            logo_path = vendor.shop.logo.path
    except:
        pass
        
    if logo_path and os.path.exists(logo_path):
        c.saveState()
        path = c.beginPath()
        path.circle(center_x, y - 10*mm, 10*mm)
        c.clipPath(path, stroke=1)
        c.drawImage(logo_path, center_x - 10*mm, y - 20*mm, 20*mm, 20*mm, preserveAspectRatio=True, anchor='c')
        c.restoreState()
        # Draw circle border
        c.setStrokeColorRGB(0.8, 0.8, 0.8)
        c.circle(center_x, y - 10*mm, 10*mm, stroke=1, fill=0)
        c.setStrokeColorRGB(0, 0, 0)
        y -= 23 * mm
    else:
        y -= 5 * mm

    # 2. Business Name
    store_name = vendor.business_name
    try:
        if hasattr(vendor, 'shop') and vendor.shop.shop_name:
            store_name = vendor.shop.shop_name
    except:
        pass

    c.setFont("Helvetica-Bold", 14)
    c.drawCentredString(center_x, y, store_name.upper()[:30])
    y -= 5 * mm
    
    # 3. Address
    c.setFont("Helvetica", 8)
    address = vendor.address or "No Address Provided"
    lines = textwrap.wrap(address, width=45)
    for line in lines:
        c.drawCentredString(center_x, y, line)
        y -= 3.5 * mm

    # 4. Phone
    phone = vendor.phone or "No Phone Provided"
    c.drawCentredString(center_x, y, f"Tel: {phone}")
    y -= 4 * mm
    
    # 5. Solid Line
    c.setLineWidth(0.5)
    c.line(5*mm, y, 75*mm, y)
    y -= 6 * mm
    
    # 6. Title
    c.setFont("Helvetica-Bold", 11)
    c.drawCentredString(center_x, y, title.upper())
    y -= 8 * mm
    
    # 7. Date, Receipt No, Customer, Method, Staff (Aligned)
    # Row 1: Date and Method
    c.setFont("Helvetica-Bold", 8)
    c.drawString(5*mm, y, "Date:")
    c.setFont("Helvetica", 8)
    c.drawString(14*mm, y, created_at.strftime('%d/%m/%Y %H:%M'))
    
    c.setFont("Helvetica-Bold", 8)
    c.drawString(42*mm, y, "Method:")
    c.setFont("Helvetica", 8)
    c.drawString(54*mm, y, method_name.title())
    y -= 4 * mm
    
    # Row 2: Inv No and Staff
    c.setFont("Helvetica-Bold", 8)
    if title == "PAYMENT RECEIPT":
        c.drawString(5*mm, y, "Receipt No:")
        c.setFont("Helvetica", 8)
        c.drawString(22*mm, y, str(reference_no))
    else:
        c.drawString(5*mm, y, "Inv No:")
        c.setFont("Helvetica", 8)
        c.drawString(16*mm, y, str(reference_no))
        
    c.setFont("Helvetica-Bold", 8)
    c.drawString(42*mm, y, "Staff:")
    c.setFont("Helvetica", 8)
    c.drawString(51*mm, y, staff_name.title())
    y -= 4 * mm
    
    # Row 3: Customer
    c.setFont("Helvetica-Bold", 8)
    c.drawString(5*mm, y, "Customer:")
    c.setFont("Helvetica", 8)
    c.drawString(20*mm, y, customer.get_full_name().title())
    y -= 8 * mm
    
    return y

def draw_footer_details(c, y, center_x):
    y -= 8 * mm
    # Signature
    c.setDash(1, 2)
    c.line(30*mm, y, 50*mm, y)
    c.setDash()
    y -= 4 * mm
    c.setFont("Helvetica", 9)
    c.drawCentredString(center_x, y, "Signature")
    y -= 10 * mm
    
    # THANK YOU
    c.setFont("Helvetica-Bold", 9)
    c.drawCentredString(center_x, y, "THANK YOU FOR YOUR PATRONAGE!")
    y -= 5 * mm
    
    # Timestamp and Developed by
    c.setFont("Helvetica", 6)
    c.drawCentredString(center_x, y, timezone.now().strftime("%d/%m/%Y, %I:%M:%S %p"))
    y -= 4 * mm
    
    c.setFillColor(HexColor("#888888"))
    c.drawCentredString(center_x, y, "Developed by Kymetra Innovations (08035932192)")
    
    return y


@extend_schema(tags=['Payments'])
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def generate_payment_receipt(request, payment_id):
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor profile required'}, status=403)
        
    payment = get_object_or_404(Payment, id=payment_id, vendor=vendor)
    customer = payment.customer

    buffer = io.BytesIO()
    width = 80 * mm
    height = 200 * mm
    c = canvas.Canvas(buffer, pagesize=(width, height))
    c.setTitle(f"Receipt - {customer.first_name} {customer.last_name}")
    
    y = height - 10 * mm
    center_x = width / 2.0
    
    method_name = getattr(payment.method, 'name', None) or getattr(payment.account_type, 'name', "Cash")
    staff_name = "System"
    if payment.created_by:
        staff_name = getattr(payment.created_by, 'full_name', '') or payment.created_by.email
        
    y = draw_header_and_footer(c, vendor, "PAYMENT RECEIPT", payment.reference_no, payment.created_at, customer, method_name, staff_name, y, center_x, width)
    
    # Gray Box for amounts
    box_height = 25 * mm
    c.setFillColorRGB(0.96, 0.96, 0.96)
    c.rect(5*mm, y - box_height + 4*mm, 70*mm, box_height, stroke=0, fill=1)
    
    c.setFillColorRGB(0, 0, 0)
    
    value_x = 42 * mm
    
    # Row 1: Amount Paid
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(8*mm, y, "Amount Paid:")
    c.setFont("Helvetica", 8.5)
    c.drawRightString(72*mm, y, format_currency(payment.amount))
    y -= 5 * mm
    
    latest_ledger = CustomerLedger.objects.filter(customer=customer).order_by('-id').first()
    balance = latest_ledger.balance_after if latest_ledger else 0
    previous_due = float(balance) + float(payment.amount)
    
    # Row 2: Previous Due
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(8*mm, y, "Previous Due:")
    c.setFont("Helvetica", 8.5)
    c.drawRightString(72*mm, y, format_currency(previous_due))
    y -= 5 * mm
    
    # Row 3: Balance
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(8*mm, y, "Balance:")
    c.setFont("Helvetica", 8.5)
    c.drawRightString(72*mm, y, format_currency(balance))
    y -= 10 * mm
    
    draw_footer_details(c, y, center_x)
    
    c.showPage()
    c.save()
    
    buffer.seek(0)
    filename = f"Receipt_{customer.first_name}_{customer.last_name}_{payment.id}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=filename)


@extend_schema(tags=['Sales'])
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def generate_invoice_receipt(request, sale_id):
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor profile required'}, status=403)
        
    sale = get_object_or_404(Sale, id=sale_id, vendor=vendor)
    customer = sale.customer

    buffer = io.BytesIO()
    items_count = sale.items.count()
    height = (230 + (items_count * 5)) * mm
    width = 80 * mm
    c = canvas.Canvas(buffer, pagesize=(width, height))
    c.setTitle(f"Invoice - {customer.get_full_name()}")
    
    y = height - 10 * mm
    center_x = width / 2.0
    
    method_name = getattr(sale.account_type, 'name', "Cash")
    staff_name = "System"
    if sale.created_by:
        staff_name = getattr(sale.created_by, 'full_name', '') or sale.created_by.email

    y = draw_header_and_footer(c, vendor, "SALES INVOICE", sale.invoice_no, sale.created_at, customer, method_name, staff_name, y, center_x, width)
    
    # Items Table Header
    c.setFont("Helvetica-Bold", 7)
    c.drawString(5*mm, y, "SN")
    c.drawString(12*mm, y, "Item")
    c.drawString(45*mm, y, "Qty")
    c.drawString(52*mm, y, "Price")
    c.drawRightString(75*mm, y, "Total")
    
    y -= 2 * mm
    c.setDash(1, 1)
    c.line(5*mm, y, 75*mm, y)
    c.setDash()
    
    c.setFont("Helvetica", 7)
    for idx, item in enumerate(sale.items.all(), 1):
        y -= 4 * mm
        c.drawString(5*mm, y, str(idx))
        prod_name = item.product_id.name if item.product_id else "Unknown"
        c.drawString(12*mm, y, prod_name[:20])
        c.drawString(45*mm, y, f"{item.quantity:g}")
        c.drawString(52*mm, y, format_currency(item.unit_price).replace('N', ''))
        c.drawRightString(75*mm, y, format_currency(item.subtotal).replace('N', ''))
        
    y -= 4 * mm
    c.setDash(1, 1)
    c.line(5*mm, y, 75*mm, y)
    c.setDash()
    y -= 4 * mm
    
    # Gray Box for Totals
    box_height = 30 * mm
    c.setFillColorRGB(0.96, 0.96, 0.96)
    c.rect(5*mm, y - box_height + 4*mm, 70*mm, box_height, stroke=0, fill=1)
    
    c.setFillColorRGB(0, 0, 0)
    
    value_x = 42 * mm
    
    # Row 1: Sub Total and Discount
    c.setFont("Helvetica-Bold", 8)
    c.drawString(8*mm, y, "Sub Total:")
    c.setFont("Helvetica", 8)
    c.drawString(25*mm, y, format_currency(sale.total_amount))
    c.setFont("Helvetica-Bold", 8)
    c.drawString(42*mm, y, "Discount:")
    c.setFont("Helvetica", 8)
    c.drawString(58*mm, y, format_currency(sale.discount))
    y -= 5 * mm
    
    # Calculate grand total
    grand_total = float(sale.total_amount) - float(sale.discount)
    
    # Row 2: Grand Total and Paid Amount
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(8*mm, y, "Grand Total:")
    c.setFont("Helvetica", 8.5)
    c.drawString(28*mm, y, format_currency(grand_total))
    c.setFont("Helvetica-Bold", 8)
    c.drawString(42*mm, y, "Paid Amount:")
    c.setFont("Helvetica", 8)
    c.drawString(62*mm, y, format_currency(sale.amount_paid))
    y -= 6 * mm
    
    # Row 3: Balance (from right)
    c.setFont("Helvetica-Bold", 8.5)
    last_ledger = CustomerLedger.objects.filter(customer=customer).order_by('-id').first()
    cust_bal = last_ledger.balance_after if last_ledger else 0.00
    c.drawString(42*mm, y, "Balance:")
    c.setFont("Helvetica", 8.5)
    c.drawRightString(72*mm, y, format_currency(cust_bal))
    y -= 10 * mm
    
    draw_footer_details(c, y, center_x)
    
    c.showPage()
    c.save()
    
    buffer.seek(0)
    filename = f"Invoice_{customer.get_full_name()}_{sale.id}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=filename)
