from vendors.permissions import IsInventoryEnabled
from rest_framework import generics, permissions, filters
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema

from .models import (
    RawMaterial, Supplier, SupplierLedger,
    Purchase, PurchaseItem, SupplierPayment,
    PurchaseCartSession, PurchaseCartItem
)
from .serializers import (
    RawMaterialSerializer, SupplierSerializer, SupplierLedgerSerializer,
    PurchaseSerializer, PurchaseItemSerializer,
    SupplierPaymentSerializer,
    PurchaseCartSessionSerializer, PurchaseCartItemSerializer
)

def get_vendor(user):
    return getattr(user, 'vendor_profile', None)


# ========================= RAW MATERIAL VIEWS =========================
@extend_schema(tags=['Raw Materials'])
class RawMaterialListCreateView(generics.ListCreateAPIView):
    queryset = RawMaterial.objects.all()
    serializer_class = RawMaterialSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name']
    ordering = ['name']


@extend_schema(tags=['Raw Materials'])
class RawMaterialDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = RawMaterial.objects.all()
    serializer_class = RawMaterialSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]


# ========================= SUPPLIER VIEWS =========================
@extend_schema(tags=['Suppliers'])
class SupplierListCreateView(generics.ListCreateAPIView):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status']
    search_fields = ['first_name', 'last_name', 'business_name', 'supplier_code', 'phone', 'email']
    ordering_fields = ['first_name', 'last_name', 'created_at']
    ordering = ['first_name']

    def get_queryset(self):
        from .views import get_vendor
        vendor = get_vendor(self.request.user)
        if vendor:
            return Supplier.objects.filter(vendor=vendor)
        return Supplier.objects.none()

    def perform_create(self, serializer):
        from .views import get_vendor
        vendor = get_vendor(self.request.user)
        serializer.save(vendor=vendor)


from .serializers import (
    RawMaterialSerializer, SupplierSerializer, SupplierLedgerSerializer,
    PurchaseSerializer, PurchaseItemSerializer,
    SupplierPaymentSerializer,
    PurchaseCartSessionSerializer, PurchaseCartItemSerializer,
    SupplierFullDetailSerializer
)


@extend_schema(tags=['Suppliers'])
class SupplierDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return SupplierFullDetailSerializer
        return SupplierSerializer

    def get_queryset(self):
        from .views import get_vendor
        vendor = get_vendor(self.request.user)
        if vendor:
            return Supplier.objects.filter(vendor=vendor)
        return Supplier.objects.none()

    def perform_destroy(self, instance):
        # Block deletion if supplier has any transaction history
        if instance.purchases.exists() or instance.payments.exists() or instance.ledger.exists():
            from rest_framework.exceptions import ValidationError
            raise ValidationError({
                "detail": "This supplier cannot be deleted because they have existing transaction records (purchases or payments). Try deactivating them instead."
            })
        instance.delete()


@extend_schema(tags=['Suppliers'])
class SupplierLedgerView(generics.ListAPIView):
    serializer_class = SupplierLedgerSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_queryset(self):
        supplier_id = self.kwargs['supplier_id']
        return SupplierLedger.objects.filter(supplier_id=supplier_id).order_by('id')


# ========================= PURCHASE VIEWS =========================
@extend_schema(tags=['Purchases'])
class PurchaseListCreateView(generics.ListCreateAPIView):
    serializer_class = PurchaseSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'supplier']
    search_fields = ['purchase_no', 'supplier__first_name', 'supplier__last_name']
    ordering_fields = ['created_at', 'total_amount']
    ordering = ['-created_at']

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return Purchase.objects.filter(vendor=vendor).exclude(status='Cancelled').select_related('supplier', 'created_by').prefetch_related('items')
        return Purchase.objects.none()

    def perform_create(self, serializer):
        vendor = get_vendor(self.request.user)
        serializer.save(vendor=vendor, created_by=self.request.user)


@extend_schema(tags=['Purchases'])
class PurchaseDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PurchaseSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_queryset(self):
        from .views import get_vendor
        vendor = get_vendor(self.request.user)
        if vendor:
            return Purchase.objects.filter(vendor=vendor)
        return Purchase.objects.none()

    def _reverse_purchase_stock(self, purchase):
        """Reverse all stock changes from a purchase (delete batches, movements, reduce item qty)."""
        from django.db import transaction as db_transaction
        from inventory.models import Batch, InventoryMovement, Item

        with db_transaction.atomic():
            for pi in purchase.items.filter(item__isnull=False):
                item = pi.item
                qty_to_reverse = int(pi.quantity)

                # Delete related inventory movements
                InventoryMovement.objects.filter(
                    reference_id=f"PURCH-{purchase.purchase_no}",
                    item=item,
                    movement_type='purchase'
                ).delete()

                # Delete related batches created by this purchase
                Batch.objects.filter(
                    item=item,
                    batch_type='purchase',
                    batch_no__isnull=False
                ).filter(
                    movements__isnull=True  # batches that no longer have movements
                ).delete()

                # Reduce item quantity (floor to 0)
                item.refresh_from_db()
                new_qty = max(0, (item.quantity or 0) - qty_to_reverse)
                item.quantity = new_qty
                item.save(update_fields=['quantity'])

            # Add a Void ledger entry if purchase had an inflow ledger entry
            existing_void = SupplierLedger.objects.filter(
                supplier=purchase.supplier,
                transaction_type='Void',
                reference_id=purchase.id
            ).exists()

            if not existing_void:
                existing_purchase_entry = SupplierLedger.objects.filter(
                    supplier=purchase.supplier,
                    transaction_type='Purchase',
                    reference_id=purchase.id
                ).first()

                if existing_purchase_entry:
                    last_entry = SupplierLedger.objects.filter(
                        supplier=purchase.supplier
                    ).order_by('-id').first()
                    prev_balance = float(last_entry.balance_after) if last_entry else 0
                    void_amount = float(existing_purchase_entry.inflow)
                    new_balance = prev_balance - void_amount

                    SupplierLedger.objects.create(
                        supplier=purchase.supplier,
                        transaction_type='Void',
                        inflow=0,
                        outflow=void_amount,
                        balance_after=new_balance,
                        reference_id=purchase.id,
                        description=f"Void: Purchase {purchase.purchase_no} deleted/cancelled",
                    )

    def perform_destroy(self, instance):
        """Reverse stock and ledger, then delete the purchase."""
        self._reverse_purchase_stock(instance)
        instance.delete()

    def partial_update(self, request, *args, **kwargs):
        """On status → Cancelled, reverse stock and ledger before saving."""
        instance = self.get_object()
        new_status = request.data.get('status')

        if new_status == 'Cancelled' and instance.status != 'Cancelled':
            self._reverse_purchase_stock(instance)

        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)



# ========================= SUPPLIER PAYMENT VIEWS =========================


@extend_schema(tags=['Supplier Payments'])
class SupplierPaymentListCreateView(generics.ListCreateAPIView):
    serializer_class = SupplierPaymentSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['supplier', 'account']
    search_fields = ['reference_no', 'supplier__supplier_code']
    ordering_fields = ['created_at', 'amount']
    ordering = ['-created_at']

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return SupplierPayment.objects.filter(vendor=vendor).select_related('supplier', 'account', 'method')
        return SupplierPayment.objects.none()

    def perform_create(self, serializer):
        vendor = get_vendor(self.request.user)
        serializer.save(vendor=vendor, created_by=self.request.user)


@extend_schema(tags=['Supplier Payments'])
class SupplierPaymentDetailView(generics.RetrieveAPIView):
    queryset = SupplierPayment.objects.all()
    serializer_class = SupplierPaymentSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]


# ========================= PURCHASE CART VIEWS =========================
@extend_schema(tags=['Purchase Cart'])
class PurchaseCartSessionListCreateView(generics.ListCreateAPIView):
    serializer_class = PurchaseCartSessionSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['status', 'supplier']
    ordering = ['-created_at']

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return PurchaseCartSession.objects.filter(vendor=vendor).select_related('supplier', 'user').prefetch_related('items')
        return PurchaseCartSession.objects.none()

    def perform_create(self, serializer):
        vendor = get_vendor(self.request.user)
        serializer.save(vendor=vendor, user=self.request.user)


@extend_schema(tags=['Purchase Cart'])
class PurchaseCartSessionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PurchaseCartSessionSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return PurchaseCartSession.objects.filter(vendor=vendor)
        return PurchaseCartSession.objects.none()

    def update(self, request, *args, **kwargs):
        from rest_framework.response import Response
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        old_status = instance.status
        
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        
        updated_instance = self.get_object()
        
        if updated_instance.status == 'Checked Out' and old_status != 'Checked Out':
            self.create_purchase_from_cart(updated_instance)
            
        return Response(serializer.data)

    def create_purchase_from_cart(self, cart_session):
        from django.db import transaction
        from django.utils import timezone
        from inventory.models import Batch, InventoryMovement
        from customers.id_generators import generate_next_code
        
        with transaction.atomic():
            purchase_no = generate_next_code("PUR", Purchase, "purchase_no")
            
            # Create Purchase
            purchase = Purchase.objects.create(
                vendor=cart_session.vendor,
                supplier=cart_session.supplier,
                purchase_no=purchase_no,
                supplier_invoice_no=cart_session.supplier_invoice_no,
                total_amount=0, 
                status='Completed',
                created_by=self.request.user
            )
            
            total_amount = 0
            today = timezone.now().date()
            far_future = today.replace(year=today.year + 10)

            for cart_item in cart_session.items.all():
                if cart_item.item:
                    product = cart_item.item
                    quantity = float(cart_item.quantity)
                    unit_cost = float(cart_item.unit_cost)
                    batch_no_raw = (cart_item.batch_no or '').strip()
                    expiry_date = cart_item.expiry_date

                    # Generate batch if not present
                    if not batch_no_raw:
                        batch_no = Batch.generate_next_batch_no('purchase')
                    else:
                        batch_no = batch_no_raw

                    # Create Batch
                    batch = Batch.objects.create(
                        item=product,
                        batch_no=batch_no,
                        batch_type='purchase',
                        quantity_produced=int(quantity),
                        quantity_remaining=int(quantity),
                        production_date=today,
                        expiry_date=expiry_date if expiry_date else far_future,
                    )

                    # Create InventoryMovement
                    supplier_note = f"Purchase from {cart_session.supplier.full_name}" if cart_session.supplier else "Purchase Inflow"
                    if cart_session.notes:
                        supplier_note += f" — {cart_session.notes}"

                    InventoryMovement.objects.create(
                        item=product,
                        batch=batch,
                        vendor=cart_session.vendor,
                        movement_type='purchase',
                        quantity_in=quantity,
                        quantity_out=0,
                        reference_id=f"PURCH-{purchase_no}",
                        notes=supplier_note,
                        created_by=self.request.user,
                    )

                    # Create PurchaseItem
                    subtotal = quantity * unit_cost
                    PurchaseItem.objects.create(
                        purchase=purchase,
                        item=product,
                        quantity=quantity,
                        unit_cost=unit_cost,
                        subtotal=subtotal
                    )

                    # Update product quantity
                    product.quantity = (product.quantity or 0) + int(quantity)
                    product.save(update_fields=['quantity'])

                    total_amount += subtotal

            # Finalize Purchase total
            purchase.total_amount = total_amount
            purchase.save()

            # Ledger update is handled by the model signal/save override or serializers? 
            # Actually, `PurchaseSerializer.create/update` handles it in the previous code, but since we are doing `Purchase.objects.create` here, we must add it manually!
            if cart_session.supplier and total_amount > 0:
                last_entry = SupplierLedger.objects.filter(supplier=cart_session.supplier).order_by('-id').first()
                prev_balance = float(last_entry.balance_after) if last_entry else 0
                new_balance = prev_balance + total_amount

                SupplierLedger.objects.create(
                    supplier=cart_session.supplier,
                    transaction_type='Purchase',
                    inflow=total_amount,
                    outflow=0,
                    balance_after=new_balance,
                    reference_id=purchase.id,
                    description=f"Purchase No: {purchase.purchase_no}",
                )
            
            return purchase


@extend_schema(tags=['Purchase Cart'])
class PurchaseCartItemListCreateView(generics.ListCreateAPIView):
    serializer_class = PurchaseCartItemSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_queryset(self):
        session_id = self.kwargs.get('session_id')
        vendor = get_vendor(self.request.user)
        if session_id:
            if not PurchaseCartSession.objects.filter(id=session_id, vendor=vendor).exists():
                return PurchaseCartItem.objects.none()
            return PurchaseCartItem.objects.filter(cart_session_id=session_id)
        return PurchaseCartItem.objects.filter(cart_session__vendor=vendor)


@extend_schema(tags=['Purchase Cart'])
class PurchaseCartItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PurchaseCartItemSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return PurchaseCartItem.objects.filter(cart_session__vendor=vendor)
        return PurchaseCartItem.objects.none()


# ========================= SUPPLIER STATEMENT PDF =========================
from reportlab.platypus import (
    SimpleDocTemplate, Table as RLTable, TableStyle as RLTableStyle,
    Spacer, Paragraph, Image as RLImage,
)
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors as rl_colors
from reportlab.lib.units import inch, mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor
from decimal import Decimal
import io
import os
import pytz
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework import permissions
from drf_spectacular.utils import extend_schema
from django.utils.html import escape


@extend_schema(tags=['Suppliers'])
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated, IsInventoryEnabled])
def generate_supplier_statement_pdf(request, supplier_id):
    """Generate an A4 professional statement PDF for a supplier."""
    vendor = get_vendor(request.user)
    if not vendor:
        from rest_framework.response import Response
        return Response({'error': 'Vendor profile required'}, status=403)

    supplier = get_object_or_404(Supplier, id=supplier_id, vendor=vendor)

    # Ledger entries ordered oldest → newest
    ledger_entries = list(
        SupplierLedger.objects.filter(supplier=supplier).order_by('id')
    )

    # Batch-load Purchase / SupplierPayment for staff name lookup
    purchase_ref_ids = [e.reference_id for e in ledger_entries
                        if e.transaction_type in ('Purchase', 'Void') and e.reference_id]
    payment_ref_ids = [e.reference_id for e in ledger_entries
                       if e.transaction_type == 'Payment' and e.reference_id]

    purchase_map = {
        p.id: p for p in Purchase.objects.filter(id__in=purchase_ref_ids).select_related('created_by')
    }
    sup_payment_map = {
        p.id: p for p in SupplierPayment.objects.filter(id__in=payment_ref_ids).select_related('created_by')
    }

    def _staff(entry):
        try:
            if entry.transaction_type in ('Purchase', 'Void'):
                obj = purchase_map.get(entry.reference_id)
            else:
                obj = sup_payment_map.get(entry.reference_id)
            if obj and obj.created_by:
                u = obj.created_by
                return getattr(u, 'full_name', None) or f"{u.first_name} {u.last_name}".strip() or u.username
        except Exception:
            pass
        return '-'

    def _ref(entry):
        tt = entry.transaction_type
        rid = entry.reference_id
        if tt == 'Purchase':
            p = purchase_map.get(rid)
            return p.purchase_no if p else (f"PUR-{rid}" if rid else 'N/A')
        if tt == 'Payment':
            p = sup_payment_map.get(rid)
            return p.reference_no if (p and p.reference_no) else f"PAY-{rid or 'N/A'}"
        if tt == 'Void':
            # Show the purchase_no that was voided
            p = purchase_map.get(rid)
            return f"VOID/{p.purchase_no}" if p else f"VOID/{rid or 'N/A'}"
        if tt == 'Adjustment':
            return f"ADJ-{rid or 'N/A'}"
        return f"{tt[:3].upper()}-{rid or 'N/A'}"

    nigeria_tz = pytz.timezone('Africa/Lagos')
    from django.utils import timezone as dj_timezone
    now_str = dj_timezone.now().astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')

    from reports.pdf_branding import (
        get_vendor_branding, build_pdf_header, NumberedCanvas, format_price,
        BRAND_PRIMARY, TEXT_MUTED, BORDER_COLOR, LIGHT_BG, TEXT_DARK
    )

    store_name, store_address, store_phone, store_email, logo_path, store_website, store_tagline = get_vendor_branding(vendor)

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
        title=f"Statement_{supplier.name}"
    )
    doc.store_name = store_name
    doc.store_phone = store_phone

    elements = []
    build_pdf_header(elements, store_name, store_address, store_phone, store_email, logo_path, available_w)

    supplier_display_name = supplier.full_name.upper()
    elements.append(Paragraph(
        f"STATEMENT FOR {supplier_display_name}",
        ParagraphStyle('SupStmtTitle', fontName='Helvetica-Bold', fontSize=14,
                       alignment=1, spaceAfter=2 * mm, textColor=BRAND_PRIMARY),
    ))
    elements.append(Paragraph(
        f"Phone: {supplier.phone or '-'}  |  As of: {now_str}",
        ParagraphStyle('SupStmtSub', fontName='Helvetica', fontSize=10,
                       alignment=1, textColor=TEXT_MUTED, spaceAfter=5 * mm),
    ))

    # ── Table columns ────────────────────────────────────────────────────────
    col_widths = [
        10 * mm,  # #
        25 * mm,  # Date
        30 * mm,  # Ref. No
        41 * mm,  # Staff
        27 * mm,  # Inflow
        27 * mm,  # Outflow
        26 * mm,  # Balance
    ]

    th = ParagraphStyle('SupTH', fontName='Helvetica-Bold', fontSize=9, alignment=1, textColor=rl_colors.white)
    tc = ParagraphStyle('SupTC', fontName='Helvetica', fontSize=8.5, alignment=1, textColor=TEXT_DARK)
    tl = ParagraphStyle('SupTL', fontName='Helvetica', fontSize=8.5, alignment=0, textColor=TEXT_DARK)
    tr = ParagraphStyle('SupTR', fontName='Helvetica', fontSize=8.5, alignment=2, textColor=TEXT_DARK)

    table_data = [[
        Paragraph('#', th),
        Paragraph('Date', th),
        Paragraph('Ref. No', th),
        Paragraph('Staff', th),
        Paragraph('Inflow', th),
        Paragraph('Outflow', th),
        Paragraph('Balance', th),
    ]]

    total_inflow = Decimal('0.00')
    total_outflow = Decimal('0.00')
    running_balance = Decimal('0.00')

    for i, entry in enumerate(ledger_entries, 1):
        inflow_val = Decimal('0.00')
        outflow_val = Decimal('0.00')

        if entry.transaction_type == 'Purchase':
            # Goods received from supplier — our debt increases
            inflow_val = entry.inflow or Decimal('0.00')
            total_inflow += inflow_val
        elif entry.transaction_type in ('Payment', 'Void'):
            # Cash paid / purchase voided — our debt decreases
            outflow_val = entry.outflow or Decimal('0.00')
            total_outflow += outflow_val
        elif entry.transaction_type == 'Adjustment':
            inflow_val = entry.inflow or Decimal('0.00')
            outflow_val = entry.outflow or Decimal('0.00')
            total_inflow += inflow_val
            total_outflow += outflow_val

        running_balance += inflow_val - outflow_val

        table_data.append([
            Paragraph(str(i), tc),
            Paragraph(entry.created_at.astimezone(nigeria_tz).strftime('%d-%b-%y'), tc),
            Paragraph(_ref(entry), tc),
            Paragraph(_staff(entry), tl),
            Paragraph(format_price(inflow_val) if inflow_val else '-', tr),
            Paragraph(format_price(outflow_val) if outflow_val else '-', tr),
            Paragraph(format_price(running_balance), tr),
        ])

    tht = ParagraphStyle('SupTHT', fontName='Helvetica-Bold', fontSize=9, alignment=1, textColor=TEXT_DARK)
    trt = ParagraphStyle('SupTRT', fontName='Helvetica-Bold', fontSize=9, alignment=2, textColor=TEXT_DARK)
    table_data.append([
        Paragraph('', tht),
        Paragraph('', tht),
        Paragraph('', tht),
        Paragraph('TOTAL', tht),
        Paragraph(format_price(total_inflow), trt),
        Paragraph(format_price(total_outflow), trt),
        Paragraph(format_price(running_balance), trt),
    ])

    stmt_table = RLTable(table_data, colWidths=col_widths, repeatRows=1)
    stmt_table.setStyle(RLTableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), BRAND_PRIMARY),
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('BACKGROUND', (0, -1), (-1, -1), LIGHT_BG),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))

    elements.append(stmt_table)

    doc.build(elements, canvasmaker=NumberedCanvas)

    buffer.seek(0)
    fname = f"Statement_for_{supplier.full_name.replace(' ', '_')}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=fname)


@extend_schema(tags=['Purchases'])
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated, IsInventoryEnabled])
def generate_purchase_details_pdf(request, purchase_id):
    """Generate an A4 professional PDF for a supplier purchase order."""
    vendor = get_vendor(request.user)
    if not vendor:
        from rest_framework.response import Response
        return Response({'error': 'Vendor profile required'}, status=403)

    purchase = get_object_or_404(Purchase, id=purchase_id, vendor=vendor)
    supplier = purchase.supplier
    
    from inventory.models import InventoryMovement
    
    nigeria_tz = pytz.timezone('Africa/Lagos')
    from django.utils import timezone as dj_timezone
    order_date = purchase.created_at.astimezone(nigeria_tz).strftime('%d-%b-%Y %I:%M %p')

    from reports.pdf_branding import (
        get_vendor_branding, build_pdf_header, NumberedCanvas, format_price,
        BRAND_PRIMARY, TEXT_MUTED, BORDER_COLOR, LIGHT_BG, TEXT_DARK
    )

    store_name, store_address, store_phone, store_email, logo_path, store_website, store_tagline = get_vendor_branding(vendor)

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
        title=f"Purchase_{purchase.purchase_no}_{supplier.name}"
    )
    doc.store_name = store_name
    doc.store_phone = store_phone

    elements = []
    build_pdf_header(elements, store_name, store_address, store_phone, store_email, logo_path, available_w)

    # Title
    elements.append(Paragraph(
        "PURCHASE ORDER DETAILS",
        ParagraphStyle('PurTitle', fontName='Helvetica-Bold', fontSize=14,
                       alignment=1, spaceAfter=2 * mm, textColor=BRAND_PRIMARY),
    ))
    elements.append(Paragraph(
        f"Purchase No: {purchase.purchase_no}",
        ParagraphStyle('PurSub', fontName='Helvetica', fontSize=10,
                       alignment=1, textColor=TEXT_MUTED, spaceAfter=6 * mm),
    ))

    # Info Grid
    info_style = ParagraphStyle('PurInfoStyle', fontName='Helvetica', fontSize=9, leading=13, textColor=TEXT_DARK)
    info_label = ParagraphStyle('PurInfoLabel', fontName='Helvetica-Bold', fontSize=9, leading=13, textColor=BRAND_PRIMARY)

    sup_box = RLTable([
        [Paragraph("<b>SUPPLIER INFORMATION</b>", info_label)],
        [Paragraph(f"<b>Name:</b> {escape(supplier.full_name)}", info_style)],
        [Paragraph(f"<b>Phone:</b> {escape(supplier.phone or '-')}", info_style)],
        [Paragraph(f"<b>Address:</b> {escape(supplier.address or '-')}", info_style)],
        [Paragraph(f"<b>Email:</b> {escape(supplier.email or '-')}", info_style)],
    ], colWidths=[available_w/2 - 5*mm])
    sup_box.setStyle(RLTableStyle([
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
    ]))

    pur_box = RLTable([
        [Paragraph("<b>PURCHASE DETAILS</b>", info_label)],
        [Paragraph(f"<b>Date Recorded:</b> {order_date}", info_style)],
        [Paragraph(f"<b>Recorded By:</b> {escape(purchase.created_by.get_full_name()) if purchase.created_by else 'Admin'}", info_style)],
        [Paragraph(f"<b>Status:</b> {purchase.status}", info_style)],
        [Paragraph(f"<b>Supplier Inv:</b> {escape(purchase.supplier_invoice_no or '-')}", info_style)],
    ], colWidths=[available_w/2 - 5*mm])
    pur_box.setStyle(RLTableStyle([
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
    ]))

    info_grid = RLTable([[sup_box, pur_box]], colWidths=[available_w/2, available_w/2])
    info_grid.setStyle(RLTableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    elements.append(info_grid)
    elements.append(Spacer(1, 8 * mm))

    # Items Table
    col_widths = [10*mm, 43*mm, 33*mm, 27*mm, 17*mm, 28*mm, 28*mm]
    th = ParagraphStyle('PurTH', fontName='Helvetica-Bold', fontSize=9, alignment=1, textColor=rl_colors.white)
    tc = ParagraphStyle('PurTC', fontName='Helvetica', fontSize=8.5, alignment=1, textColor=TEXT_DARK)
    tl = ParagraphStyle('PurTL', fontName='Helvetica', fontSize=8.5, alignment=0, textColor=TEXT_DARK)
    tr = ParagraphStyle('PurTR', fontName='Helvetica', fontSize=8.5, alignment=2, textColor=TEXT_DARK)

    table_data = [[
        Paragraph('SN', th),
        Paragraph('Item Description', th),
        Paragraph('Batch', th),
        Paragraph('Expiry', th),
        Paragraph('Qty', th),
        Paragraph('Cost', th),
        Paragraph('Total', th),
    ]]

    for i, item in enumerate(purchase.items.all(), 1):
        movements = InventoryMovement.objects.filter(
            reference_id=f"PURCH-{purchase.purchase_no}",
            item=item.item,
            movement_type='purchase'
        ).select_related('batch')
        
        batch_no = "-"
        expiry_str = "-"
        if movements.exists():
            m = movements.first()
            if m.batch:
                batch_no = m.batch.batch_no
                expiry_str = m.batch.expiry_date.strftime('%d-%b-%Y') if m.batch.expiry_date else "-"

        table_data.append([
            Paragraph(str(i), tc),
            Paragraph(escape(item.item.name) if item.item else (escape(item.material.name) if item.material else "Unknown"), tl),
            Paragraph(escape(batch_no), tc),
            Paragraph(escape(expiry_str), tc),
            Paragraph(f"{item.quantity:g}", tc),
            Paragraph(format_price(item.unit_cost), tr),
            Paragraph(format_price(item.subtotal), tr),
        ])

    items_table = RLTable(table_data, colWidths=col_widths, repeatRows=1)
    items_table.setStyle(RLTableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), BRAND_PRIMARY),
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(items_table)
    elements.append(Spacer(1, 8 * mm))

    grand_total = float(purchase.total_amount)
    
    t_label = ParagraphStyle('TotalLabel', fontName='Helvetica-Bold', fontSize=10, alignment=2, textColor=TEXT_DARK)
    t_value = ParagraphStyle('TotalValue', fontName='Helvetica-Bold', fontSize=10, alignment=2, textColor=BRAND_PRIMARY)
    
    totals_data = [
        [Paragraph("Grand Total", t_label), Paragraph(format_price(grand_total), t_value)]
    ]

    totals_table = RLTable(totals_data, colWidths=[50*mm, 50*mm])
    totals_table.setStyle(RLTableStyle([
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('BACKGROUND', (0, 0), (-1, -1), LIGHT_BG),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))

    # Wrap totals table in another table to push it to the right
    wrapper_table = RLTable([[None, totals_table]], colWidths=[available_w - 100*mm, 100*mm])
    wrapper_table.setStyle(RLTableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ALIGN', (1,0), (1,0), 'RIGHT'),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
    ]))
    elements.append(wrapper_table)

    doc.build(elements, canvasmaker=NumberedCanvas)

    buffer.seek(0)
    fname = f"Purchase_{purchase.purchase_no}.pdf"
    return FileResponse(buffer, as_attachment=False, filename=fname)
