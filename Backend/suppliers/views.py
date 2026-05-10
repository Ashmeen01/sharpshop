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
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name']
    ordering = ['name']


@extend_schema(tags=['Raw Materials'])
class RawMaterialDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = RawMaterial.objects.all()
    serializer_class = RawMaterialSerializer
    permission_classes = [permissions.IsAuthenticated]


# ========================= SUPPLIER VIEWS =========================
@extend_schema(tags=['Suppliers'])
class SupplierListCreateView(generics.ListCreateAPIView):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    permission_classes = [permissions.IsAuthenticated]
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


@extend_schema(tags=['Suppliers'])
class SupplierDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SupplierSerializer
    permission_classes = [permissions.IsAuthenticated]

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
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        supplier_id = self.kwargs['supplier_id']
        return SupplierLedger.objects.filter(supplier_id=supplier_id).order_by('id')


# ========================= PURCHASE VIEWS =========================
@extend_schema(tags=['Purchases'])
class PurchaseListCreateView(generics.ListCreateAPIView):
    serializer_class = PurchaseSerializer
    permission_classes = [permissions.IsAuthenticated]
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
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        from .views import get_vendor
        vendor = get_vendor(self.request.user)
        if vendor:
            return Purchase.objects.filter(vendor=vendor)
        return Purchase.objects.none()


# ========================= SUPPLIER PAYMENT VIEWS =========================


@extend_schema(tags=['Supplier Payments'])
class SupplierPaymentListCreateView(generics.ListCreateAPIView):
    serializer_class = SupplierPaymentSerializer
    permission_classes = [permissions.IsAuthenticated]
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
    permission_classes = [permissions.IsAuthenticated]

# ========================= PURCHASE CART VIEWS =========================
@extend_schema(tags=['Purchase Cart'])
class PurchaseCartSessionListCreateView(generics.ListCreateAPIView):
    serializer_class = PurchaseCartSessionSerializer
    permission_classes = [permissions.IsAuthenticated]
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
    permission_classes = [permissions.IsAuthenticated]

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
                if cart_item.product:
                    product = cart_item.product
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
                        product=product,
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
                        product=product,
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
                        product=product,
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
    permission_classes = [permissions.IsAuthenticated]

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
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if vendor:
            return PurchaseCartItem.objects.filter(cart_session__vendor=vendor)
        return PurchaseCartItem.objects.none()
