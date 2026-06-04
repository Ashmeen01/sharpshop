from rest_framework import generics, permissions, filters, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action, api_view, permission_classes
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema
from django.db.models import Sum, F
from decimal import Decimal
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
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]  # type: ignore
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
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]  # type: ignore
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
            for sale_item in sale.items.all():  # type: ignore
                if sale_item.item:
                    item_obj = sale_item.item
                    # Add quantity back
                    item_obj.quantity = (item_obj.quantity or 0) + int(sale_item.quantity)
                    item_obj.save(update_fields=['quantity'])
                    
                    # Create void movement
                    InventoryMovement.objects.create(
                        item=item_obj,
                        vendor=vendor,
                        movement_type='void',
                        quantity_in=sale_item.quantity,
                        quantity_out=0,
                        reference_id=f"VOID-{sale.invoice_no}",
                        notes=f"Voiding Sale {sale.invoice_no}",
                        created_by=request.user,
                    )
                    
                    # Add back to the latest batch
                    latest_batch = Batch.objects.filter(item=item_obj).order_by('-created_at').first()
                    if latest_batch:
                        latest_batch.quantity_remaining += int(sale_item.quantity)
                        latest_batch.save(update_fields=['quantity_remaining'])
            
            # Re-sync item total quantity just to be sure
            for sale_item in sale.items.all():  # type: ignore
                if sale_item.item:
                    total_remaining = Batch.objects.filter(item=sale_item.item).aggregate(
                        total=Sum('quantity_remaining')
                    )['total'] or 0
                    sale_item.item.quantity = total_remaining
                    sale_item.item.save(update_fields=['quantity'])
                    
                    # Cascade to online products: Disabled as per user request to separate Inventory and E-Shop
                    # from inventory.models import InventoryProductLink
                    # links = InventoryProductLink.objects.filter(inventory_item=sale_item.item, sync_stock=True)
                    # for link in links:
                    #     product = link.online_product
                    #     product.quantity = sale_item.item.quantity
                    #     product.save(update_fields=['quantity'])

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
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]  # type: ignore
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
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]  # type: ignore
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
    filter_backends = [DjangoFilterBackend]  # type: ignore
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
            
            total_amount = Decimal('0.00')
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
    c.drawCentredString(center_x, y, "Developed by SharpShop AI (09018184010)")
    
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
    height = 135 * mm  # Increased fixed height for payment receipt
    width = 80 * mm
    c = canvas.Canvas(buffer, pagesize=(width, height))
    c.setTitle(f"Receipt - {customer.first_name} {customer.last_name}")
    
    y = height - 10 * mm
    center_x = width / 2.0
    
    method_name = getattr(payment.method, 'name', None) or getattr(payment.account_type, 'name', "Cash")
    staff_name = "System"
    if payment.created_by:
        staff_name = getattr(payment.created_by, 'full_name', '') or payment.created_by.email
        
    # --- HEADER ---
    store_name = vendor.business_name
    try:
        if hasattr(vendor, 'shop') and vendor.shop.shop_name:
            store_name = vendor.shop.shop_name
    except:
        pass

    brand_color = HexColor('#042D53')
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Bold", 12)
    c.drawCentredString(center_x, y, store_name.upper()[:30])
    c.setFillColorRGB(0, 0, 0)
    y -= 5 * mm
    
    c.setFont("Helvetica", 10)
    address = vendor.address or "No Address Provided"
    lines = textwrap.wrap(address, width=35)
    for line in lines:
        c.drawCentredString(center_x, y, line)
        y -= 4 * mm

    phone = vendor.phone or "No Phone Provided"
    c.drawCentredString(center_x, y, f"{phone}")
    y -= 4 * mm
    
    # Dashed line
    c.setLineWidth(0.5)
    c.setDash(2, 2)
    c.line(2*mm, y, 78*mm, y)
    c.setDash()
    y -= 6 * mm
    
    # --- CUSTOMER INFO ---
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Customer:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, customer.get_full_name() or "Regular Customer")
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Phone:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, customer.phone_no or "00000000000")
    y -= 8 * mm
    
    # --- RECEIPT INFO ---
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Receipt No:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, str(payment.reference_no))
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Date:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, payment.created_at.strftime('%d-%b-%Y'))
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Method:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, method_name.title())
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Staff:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, staff_name.title())
    y -= 6 * mm
    
    # --- PAYMENT DETAILS ---
    box_height = 20 * mm
    y -= box_height
    box_startY = y
    box_startX = 4 * mm
    box_endX = 76 * mm
    
    c.setDash() # solid line
    c.rect(box_startX, box_startY, box_endX - box_startX, box_height, stroke=1, fill=0)
    
    text_y = box_startY + box_height - 6 * mm
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(box_startX + 2*mm, text_y, "Amount Paid:")
    c.setFont("Helvetica-Bold", 10)
    c.drawRightString(box_endX - 2*mm, text_y, format_currency(payment.amount).replace('N', ''))
    c.setFillColorRGB(0, 0, 0)
    
    latest_ledger = CustomerLedger.objects.filter(customer=customer).order_by('-id').first()
    balance = latest_ledger.balance_after if latest_ledger else 0
    previous_due = float(balance) + float(payment.amount)
    
    text_y -= 6 * mm
    c.setFont("Helvetica", 9)
    c.drawString(box_startX + 2*mm, text_y, "Previous Due:")
    c.drawRightString(box_endX - 2*mm, text_y, format_currency(previous_due).replace('N', ''))
    
    text_y -= 6 * mm
    c.setFont("Helvetica", 9)
    c.drawString(box_startX + 2*mm, text_y, "New Balance:")
    c.drawRightString(box_endX - 2*mm, text_y, format_currency(balance).replace('N', ''))
    
    # --- SIGNATURE ---
    y -= 12 * mm
    c.setFont("Helvetica", 10)
    c.drawString(4*mm, y, "Signature:")
    c.line(24*mm, y, 76*mm, y)
    
    # --- FOOTER ---
    footer_y = 5 * mm
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Oblique", 7)
    c.drawString(4*mm, footer_y, "Kymetra Innovations")
    c.setFillColorRGB(0, 0, 0)
    c.drawRightString(76*mm, footer_y, "08035932192")
    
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
    items_count = sale.items.count()  # type: ignore
    # Increased height multiplier to add a small margin
    height = (135 + (items_count * 10)) * mm
    width = 80 * mm
    c = canvas.Canvas(buffer, pagesize=(width, height))
    c.setTitle(f"Invoice - {customer.get_full_name()}")
    
    y = height - 10 * mm
    center_x = width / 2.0
    
    staff_name = "System"
    if sale.created_by:
        staff_name = getattr(sale.created_by, 'full_name', '') or sale.created_by.email
        
    # --- HEADER ---
    store_name = vendor.business_name
    try:
        if hasattr(vendor, 'shop') and vendor.shop.shop_name:
            store_name = vendor.shop.shop_name
    except:
        pass

    brand_color = HexColor('#042D53')
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Bold", 12)
    c.drawCentredString(center_x, y, store_name.upper()[:30])
    c.setFillColorRGB(0, 0, 0)
    y -= 5 * mm
    
    c.setFont("Helvetica", 10)
    address = vendor.address or "No Address Provided"
    lines = textwrap.wrap(address, width=35)
    for line in lines:
        c.drawCentredString(center_x, y, line)
        y -= 4 * mm

    phone = vendor.phone or "No Phone Provided"
    c.drawCentredString(center_x, y, f"{phone}")
    y -= 4 * mm
    
    # Dashed line
    c.setLineWidth(0.5)
    c.setDash(2, 2)
    c.line(2*mm, y, 78*mm, y)
    c.setDash()
    y -= 6 * mm
    
    # --- CUSTOMER INFO ---
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Customer:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, customer.get_full_name() or "Regular Customer")
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Phone:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, customer.phone_no or "00000000000")
    y -= 8 * mm
    
    # --- INVOICE INFO ---
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Invoice:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, f"#{sale.invoice_no}")
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Date:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, sale.created_at.strftime('%d-%b-%Y'))
    y -= 5 * mm
    
    c.setFont("Helvetica-Bold", 10)
    c.drawString(4*mm, y, "Staff:")
    c.setFont("Helvetica", 10)
    c.drawString(24*mm, y, staff_name.title())
    y -= 6 * mm
    
    # --- ITEMS TABLE ---
    col_x = [2*mm, 8*mm, 42*mm, 54*mm, 62*mm, 78*mm]
    
    # Top line
    c.setLineWidth(0.5)
    c.line(col_x[0], y, col_x[5], y)
    y -= 5 * mm
    
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(col_x[0] + 1*mm, y + 1.5*mm, "#")
    c.drawString(col_x[1] + 1*mm, y + 1.5*mm, "Item")
    c.drawString(col_x[2] + 1*mm, y + 1.5*mm, "Rate")
    c.drawString(col_x[3] + 1*mm, y + 1.5*mm, "Qty")
    c.drawString(col_x[4] + 1*mm, y + 1.5*mm, "Amount")
    c.setFillColorRGB(0, 0, 0)
    
    # Bottom line
    c.line(col_x[0], y, col_x[5], y)
    
    # Header vertical lines
    for x in col_x:
        c.line(x, y + 5*mm, x, y)
        
    c.setFont("Helvetica", 9)
    table_top_y = y
    
    for idx, item in enumerate(sale.items.all(), 1):
        prod_name = item.product_id.name if item.product_id else "Unknown"
        lines = textwrap.wrap(prod_name, width=16)
        
        row_height = max(1, len(lines)) * 4 * mm + 2 * mm
        y -= row_height
        
        # text
        c.drawString(col_x[0] + 1*mm, y + row_height - 4*mm, str(idx))
        
        text_y = y + row_height - 4*mm
        for line in lines:
            c.drawString(col_x[1] + 1*mm, text_y, line)
            text_y -= 4 * mm
            
        rate_str = f"{float(item.unit_price):,.0f}"
        qty_str = f"{item.quantity:g}"
        amt_str = f"{float(item.subtotal):,.0f}"
        
        c.drawString(col_x[2] + 1*mm, y + row_height - 4*mm, rate_str)
        c.drawString(col_x[3] + 1*mm, y + row_height - 4*mm, qty_str)
        c.drawString(col_x[4] + 1*mm, y + row_height - 4*mm, amt_str)
        
        # Row bottom line
        c.line(col_x[0], y, col_x[5], y)

    # Draw vertical lines for the table body
    for x in col_x:
        c.line(x, table_top_y, x, y)
        
    y -= 2 * mm
    
    # --- TOTAL BOX ---
    total_y = y - 6 * mm
    box_startX = 28 * mm
    box_endX = col_x[5] # 78 * mm
    c.rect(box_startX, total_y, box_endX - box_startX, 6 * mm, fill=0)
    
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(box_startX + 2*mm, total_y + 1.5*mm, "Total")
    
    # Divider before N (aligns with Qty column start)
    div1_x = col_x[3] # 54 * mm
    c.line(div1_x, total_y, div1_x, total_y + 6*mm)
    c.drawString(div1_x + 2*mm, total_y + 1.5*mm, "N")
    
    # Divider before amount (aligns with Amount column start)
    div2_x = col_x[4] # 62 * mm
    c.line(div2_x, total_y, div2_x, total_y + 6*mm)
    c.drawString(div2_x + 1*mm, total_y + 1.5*mm, f"{float(sale.total_amount):,.0f}")
    c.setFillColorRGB(0, 0, 0)
    
    # --- SIGNATURE ---
    sig_y = total_y - 12 * mm
    c.setFont("Helvetica", 10)
    c.drawString(4*mm, sig_y, "Signature:")
    c.setDash()
    c.setLineWidth(0.5)
    c.line(24*mm, sig_y, 76*mm, sig_y)
    
    # --- FOOTER ---
    footer_y = 5 * mm
    c.setFillColor(brand_color)
    c.setFont("Helvetica-Oblique", 7)
    c.drawString(4*mm, footer_y, "Kymetra Innovations")
    c.setFillColorRGB(0, 0, 0)
    c.drawRightString(76*mm, footer_y, "08035932192")
    
    c.showPage()
    c.save()
    
    buffer.seek(0)
    filename = f"Invoice_{customer.get_full_name()}_{sale.id}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=filename)


# ========================= CUSTOMER STATEMENT PDF =========================
from reportlab.platypus import SimpleDocTemplate, Table as RLTable, TableStyle as RLTableStyle, Spacer, Paragraph, Image as RLImage
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors as rl_colors
from reportlab.lib.units import inch, mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor
from decimal import Decimal
import pytz

_BRAND_COLOR = HexColor('#042D53')  # hsl(209,91%,17%) — matches sidenav bg-primary


from django.utils.html import escape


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
        logo_img = RLImage(logo_path, width=1.1 * inch, height=1.1 * inch)
        hdr_table = RLTable(
            [[logo_img, header_para, '']],
            colWidths=[1.3 * inch, available_width - 2.6 * inch, 1.3 * inch],
        )
        hdr_table.setStyle(RLTableStyle([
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

    divider = RLTable([['']], colWidths=[available_width])
    divider.setStyle(RLTableStyle([
        ('LINEBELOW', (0, 0), (-1, -1), 2, _BRAND_COLOR),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))
    elements.append(divider)
    elements.append(Spacer(1, 6 * mm))


@extend_schema(tags=['Customers'])
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def generate_customer_statement_pdf(request, customer_id):
    """Generate an A4 professional statement PDF for a customer."""
    vendor = get_vendor(request.user)
    if not vendor:
        from rest_framework.response import Response
        return Response({'error': 'Vendor profile required'}, status=403)

    customer = get_object_or_404(Customer, id=customer_id, vendor=vendor)

    # Ledger entries (ordered oldest → newest for running balance)
    ledger_entries = list(
        CustomerLedger.objects.filter(customer=customer).order_by('id')
    )

    # Batch-load Sale / Payment objects for staff name lookup
    invoice_ref_ids = [e.reference_id for e in ledger_entries
                       if e.transaction_type in ('Invoice', 'Void') and e.reference_id]
    payment_ref_ids = [e.reference_id for e in ledger_entries
                       if e.transaction_type == 'Payment' and e.reference_id]

    sale_map = {s.id: s for s in Sale.objects.filter(id__in=invoice_ref_ids).select_related('created_by')}
    payment_map = {p.id: p for p in Payment.objects.filter(id__in=payment_ref_ids).select_related('created_by')}

    def _staff(entry):
        try:
            if entry.transaction_type in ('Invoice', 'Void'):
                obj = sale_map.get(entry.reference_id)
            else:
                obj = payment_map.get(entry.reference_id)
            if obj and obj.created_by:
                u = obj.created_by
                return getattr(u, 'full_name', None) or f"{getattr(u, 'first_name', '')} {getattr(u, 'last_name', '')}".strip() or getattr(u, 'email', '-')
        except Exception:
            pass
        return '-'

    def _ref(entry):
        tt = entry.transaction_type
        rid = entry.reference_id or ''
        if tt == 'Invoice':
            return f"sale-{rid}"
        if tt == 'Payment':
            return f"pay-{rid}"
        if tt == 'Void':
            return f"canc-{rid}"
        return tt.lower()

    nigeria_tz = pytz.timezone('Africa/Lagos')
    from django.utils import timezone as dj_timezone
    now_str = dj_timezone.now().astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')

    store_name, store_address, store_phone, logo_path = _get_vendor_branding(vendor)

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
        bottomMargin=32 * mm,   # room for footer bar
    )

    elements = []

    # Header
    _build_pdf_header(elements, store_name, store_address, store_phone, logo_path, available_w)

    # Title
    elements.append(Paragraph(
        f"Statement for {customer.get_full_name().upper()}",
        ParagraphStyle('StmtTitle', fontName='Helvetica-Bold', fontSize=14,
                       alignment=1, spaceAfter=3 * mm),
    ))
    elements.append(Paragraph(
        f"Phone: {customer.phone_no or '-'}  |  As of: {now_str}",
        ParagraphStyle('StmtSub', fontName='Helvetica', fontSize=10.5,
                       alignment=1, textColor=rl_colors.HexColor('#475569'),
                       spaceAfter=5 * mm),
    ))
    elements.append(Spacer(1, 4 * mm))

    # ── Table columns (total = available_w) ─────────────────────────────────
    # Total width is approx 186mm. 
    # Reducing Staff (was 55) to 40. Distributing extra 15mm.
    col_widths = [
        10 * mm,  # #
        25 * mm,  # Date
        30 * mm,  # Reference
        41 * mm,  # Staff (Reduced)
        27 * mm,  # Outflow
        27 * mm,  # Inflow
        26 * mm,  # Balance
    ]

    th = ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=10.5, alignment=1,
                        textColor=rl_colors.white)
    tc = ParagraphStyle('TC', fontName='Helvetica', fontSize=10, alignment=1)
    tl = ParagraphStyle('TL', fontName='Helvetica', fontSize=10, alignment=0)
    # Changed alignment from 2 (Right) to 0 (Left) as requested
    tr = ParagraphStyle('TR', fontName='Helvetica', fontSize=10, alignment=0)

    table_data = [[
        Paragraph('#', th),
        Paragraph('Date', th),
        Paragraph('Reference', th),
        Paragraph('Staff', th),
        Paragraph('Outflow', th),
        Paragraph('Inflow', th),
        Paragraph('Balance', th),
    ]]

    total_outflow = Decimal('0.00')
    total_inflow = Decimal('0.00')

    for i, entry in enumerate(ledger_entries, 1):
        outflow_val = Decimal('0.00')
        inflow_val = Decimal('0.00')

        if entry.transaction_type == 'Invoice':
            outflow_val = entry.outflow or Decimal('0.00')
            total_outflow += outflow_val
        elif entry.transaction_type == 'Payment':
            inflow_val = entry.inflow or Decimal('0.00')
            total_inflow += inflow_val
        elif entry.transaction_type == 'Void':
            outflow_val = entry.inflow or Decimal('0.00')

        balance_val = entry.balance_after or Decimal('0.00')

        table_data.append([
            Paragraph(str(i), tc),
            Paragraph(entry.created_at.astimezone(nigeria_tz).strftime('%d-%b-%y'), tc),
            Paragraph(_ref(entry), tc),
            Paragraph(_staff(entry), tl),
            Paragraph(f"{outflow_val:,.2f}" if outflow_val else '-', tr),
            Paragraph(f"{inflow_val:,.2f}" if inflow_val else '-', tr),
            Paragraph(f"{balance_val:,.2f}", tr),
        ])

    # Totals row
    final_balance = ledger_entries[-1].balance_after if ledger_entries else Decimal('0.00')
    tht = ParagraphStyle('THT', fontName='Helvetica-Bold', fontSize=10.5, alignment=1)
    trt = ParagraphStyle('TRT', fontName='Helvetica-Bold', fontSize=10.5, alignment=0)
    table_data.append([
        Paragraph('', tht),
        Paragraph('', tht),
        Paragraph('', tht),
        Paragraph('TOTAL', tht),
        Paragraph(f"{total_outflow:,.2f}", trt),
        Paragraph(f"{total_inflow:,.2f}", trt),
        Paragraph(f"{final_balance:,.2f}", trt),
    ])

    stmt_table = RLTable(table_data, colWidths=col_widths, repeatRows=1)
    n_rows = len(table_data)
    zebra_cmds = [
        ('BACKGROUND', (0, row), (-1, row), HexColor('#F1F5F9'))
        for row in range(2, n_rows - 1, 2)
    ]
    stmt_table.setStyle(RLTableStyle([
        # Header row
        ('BACKGROUND', (0, 0), (-1, 0), _BRAND_COLOR),
        ('LINEBELOW', (0, 0), (-1, 0), 1.5, _BRAND_COLOR),
        # Grid
        ('GRID', (0, 0), (-1, -1), 0.5, HexColor('#CBD5E1')),
        # Totals row
        ('BACKGROUND', (0, -1), (-1, -1), HexColor('#EFF6FF')),
        ('LINEABOVE', (0, -1), (-1, -1), 1, _BRAND_COLOR),
        # General
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 8),    # Increased row height/padding
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8), # Increased row height/padding
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        *zebra_cmds,
    ]))

    elements.append(stmt_table)

    # ── Footer drawn on every page ───────────────────────────────────────────
    footer_h = 30
    footer_y = 0

    def _on_page(canvas, doc):
        canvas.saveState()
        canvas.setFillColor(_BRAND_COLOR)
        canvas.rect(0, footer_y, page_w, footer_h, stroke=0, fill=1)

        canvas.setFillColor(rl_colors.white)
        canvas.setFont('Helvetica-Bold', 7)
        # Left-aligned store info matching header
        footer_text = f"{store_name.upper()}  |  {store_address}  |  {store_phone}"
        canvas.drawString(L_MARGIN, footer_y + 16, footer_text)
        
        canvas.setFont('Helvetica', 7)
        canvas.drawString(L_MARGIN, footer_y + 7,
                          "Developed by Kymetra Innovations phone 08035932192")

        canvas.setFont('Helvetica-Bold', 7.5)
        canvas.drawRightString(page_w - R_MARGIN, footer_y + 12,
                               f"Page {doc.page}")
        canvas.setTitle(f"Statement for {customer.get_full_name()}")
        canvas.restoreState()

    doc.build(elements, onFirstPage=_on_page, onLaterPages=_on_page)

    buffer.seek(0)
    fname = f"Statement_for_{customer.get_full_name().replace(' ', '_')}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=fname)


@extend_schema(tags=['Sales'])
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def generate_billing_order_pdf(request, sale_id):
    """Generate an A4 professional PDF for a billing order (sale)."""
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor profile required'}, status=403)

    sale = get_object_or_404(Sale, id=sale_id, vendor=vendor)
    customer = sale.customer
    
    from inventory.models import InventoryMovement
    
    nigeria_tz = pytz.timezone('Africa/Lagos')
    from django.utils import timezone as dj_timezone
    now_str = dj_timezone.now().astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')
    order_date = sale.created_at.astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')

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

    # Title
    elements.append(Paragraph(
        "ORDER DETAILS",
        ParagraphStyle('OrderTitle', fontName='Helvetica-Bold', fontSize=16,
                       alignment=1, spaceAfter=2 * mm),
    ))
    elements.append(Paragraph(
        f"Invoice No: {sale.invoice_no}",
        ParagraphStyle('OrderSub', fontName='Helvetica', fontSize=10,
                       alignment=1, textColor=rl_colors.HexColor('#475569'),
                       spaceAfter=6 * mm),
    ))

    # Info Grid (Customer & Order Info)
    info_style = ParagraphStyle('InfoStyle', fontName='Helvetica', fontSize=9, leading=13)
    info_label = ParagraphStyle('InfoLabel', fontName='Helvetica-Bold', fontSize=9, leading=13)

    payment_status = "UNPAID"
    net_total = float(sale.total_amount) - float(sale.discount or 0)
    if float(sale.amount_paid) >= net_total:
        payment_status = "PAID"
    elif float(sale.amount_paid) > 0:
        payment_status = "PART-PAYMENT"

    # Cleaner layout: Two separate tables with distinct styling
    cust_box = RLTable([
        [Paragraph("<b>CUSTOMER INFORMATION</b>", info_label)],
        [Paragraph(f"<b>Name:</b> {escape(customer.get_full_name())}", info_style)],
        [Paragraph(f"<b>Phone:</b> {escape(customer.phone_no or '-')}", info_style)],
        [Paragraph(f"<b>Address:</b> {escape(customer.address or '-')}", info_style)],
        [Paragraph(f"<b>Email:</b> {escape(customer.email_address or '-')}", info_style)],
    ], colWidths=[available_w/2 - 5*mm])
    cust_box.setStyle(RLTableStyle([
        ('BOTTOMPADDING', (0,0), (-1,-1), 1),
        ('TOPPADDING', (0,0), (-1,-1), 1),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
    ]))

    order_box = RLTable([
        [Paragraph("<b>ORDER DETAILS</b>", info_label)],
        [Paragraph(f"<b>Order Date:</b> {order_date}", info_style)],
        [Paragraph(f"<b>Staff:</b> {escape(sale.created_by.get_full_name()) if sale.created_by else 'System'}", info_style)],
        [Paragraph(f"<b>Payment Status:</b> {payment_status}", info_style)],
        [Paragraph(f"<b>Method:</b> {escape(sale.payment_method or '-')}", info_style)],
    ], colWidths=[available_w/2 - 5*mm])
    order_box.setStyle(RLTableStyle([
        ('BOTTOMPADDING', (0,0), (-1,-1), 1),
        ('TOPPADDING', (0,0), (-1,-1), 1),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
    ]))

    info_grid = RLTable([[cust_box, order_box]], colWidths=[available_w/2, available_w/2])
    info_grid.setStyle(RLTableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    elements.append(info_grid)
    elements.append(Spacer(1, 10 * mm))

    # Items Table - Equalized financial columns (Price, Disc, Total at 30mm each)
    col_widths = [10*mm, 35*mm, 35*mm, 16*mm, 30*mm, 30*mm, 30*mm]
    th = ParagraphStyle('OrderTH', fontName='Helvetica-Bold', fontSize=9.5, alignment=0, textColor=rl_colors.white)
    tc = ParagraphStyle('OrderTC', fontName='Helvetica', fontSize=9, alignment=0)
    tl = ParagraphStyle('OrderTL', fontName='Helvetica', fontSize=9, alignment=0)
    tr = ParagraphStyle('OrderTR', fontName='Helvetica', fontSize=9, alignment=0) # Now Left-aligned

    table_data = [[
        Paragraph('SN', th),
        Paragraph('Item Description', th),
        Paragraph('Batch', th),
        Paragraph('Qty', th),
        Paragraph('Price', th),
        Paragraph('Disc.', th),
        Paragraph('Total', th),
    ]]

    for i, item in enumerate(sale.items.all(), 1):  # type: ignore
        movements = InventoryMovement.objects.filter(
            reference_id=sale.invoice_no,
            product=item.product_id,
            movement_type='sale'
        ).select_related('batch')
        batches = ", ".join([m.batch.batch_no for m in movements if m.batch]) or "-"
        
        table_data.append([
            Paragraph(str(i), tc),
            Paragraph(escape(item.product_id.name) if item.product_id else "Unknown", tl),
            Paragraph(escape(batches), tc),
            Paragraph(f"{item.quantity:g}", tc),
            Paragraph(f"{float(item.unit_price):,.2f}", tr),
            Paragraph("-", tc),
            Paragraph(f"{float(item.subtotal):,.2f}", tr),
        ])

    items_table = RLTable(table_data, colWidths=col_widths, repeatRows=1)
    items_table.setStyle(RLTableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), _BRAND_COLOR),
        ('TEXTCOLOR', (0, 0), (-1, 0), rl_colors.white),
        ('GRID', (0, 0), (-1, -1), 0.5, rl_colors.black), # Visible Black Borders
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 7),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
    ]))
    elements.append(items_table)
    
    # --- Totals Section (Separated with more space) ---
    elements.append(Spacer(1, 12 * mm))
    
    subtotal = float(sale.total_amount)
    discount_total = float(sale.discount or 0)
    grand_total = subtotal - discount_total
    amount_paid = float(sale.amount_paid or 0)
    balance = grand_total - amount_paid

    t_label = ParagraphStyle('TotalLabel', fontName='Helvetica-Bold', fontSize=10, alignment=0)
    t_value = ParagraphStyle('TotalValue', fontName='Helvetica-Bold', fontSize=10, alignment=0)

    totals_data = [
        [Paragraph("Subtotal", t_label), Paragraph(f"{subtotal:,.2f}", t_value)],
    ]
    if discount_total > 0:
        totals_data.append([Paragraph("Discount", t_label), Paragraph(f"-{discount_total:,.2f}", t_value)])
    
    totals_data.extend([
        [Paragraph("Grand Total", t_label), Paragraph(f"{grand_total:,.2f}", t_value)],
        [Paragraph("Paid Amount", t_label), Paragraph(f"{amount_paid:,.2f}", t_value)],
        [Paragraph("Balance Due", t_label), Paragraph(f"{balance:,.2f}", t_value)],
    ])

    # Totals table columns equalized (50mm + 50mm = 100mm)
    totals_table = RLTable(totals_data, colWidths=[50*mm, 50*mm])
    totals_table.setStyle(RLTableStyle([
        ('GRID', (0, 0), (-1, -1), 0.5, rl_colors.black), # Visible Black Borders
        ('BACKGROUND', (0, 0), (-1, -1), HexColor('#F8FAFC')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
    ]))

    # Wrap totals table in another table to push it to the right
    wrapper_table = RLTable([[None, totals_table]], colWidths=[available_w - 100*mm, 100*mm])
    wrapper_table.setStyle(RLTableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ALIGN', (1,0), (1,0), 'RIGHT'),
    ]))
    elements.append(wrapper_table)

    # Footer Logic
    def _on_page(canvas, doc):
        canvas.saveState()
        footer_h = 30
        footer_y = 0
        canvas.setFillColor(_BRAND_COLOR)
        canvas.rect(0, footer_y, page_w, footer_h, stroke=0, fill=1)

        canvas.setFillColor(rl_colors.white)
        canvas.setFont('Helvetica-Bold', 7)
        footer_text = f"{store_name.upper()}  |  {store_address}  |  {store_phone}"
        canvas.drawString(L_MARGIN, footer_y + 16, footer_text)
        
        canvas.setFont('Helvetica', 7)
        canvas.drawString(L_MARGIN, footer_y + 7, "Developed by SharpShop AI (09018184010)")

        canvas.setFont('Helvetica-Bold', 7.5)
        canvas.drawRightString(page_w - R_MARGIN, footer_y + 12, f"Page {doc.page}")
        canvas.setTitle(f"Order Detail - {sale.invoice_no}")
        canvas.restoreState()

    doc.build(elements, onFirstPage=_on_page, onLaterPages=_on_page)

    buffer.seek(0)
    fname = f"Order_{sale.invoice_no}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=fname)

