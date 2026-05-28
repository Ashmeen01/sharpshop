from rest_framework import serializers
from .models import (
    RawMaterial, Supplier, SupplierLedger,
    Purchase, PurchaseItem,
    SupplierPayment, PurchaseCartSession, PurchaseCartItem
)

# ==================================================ROW MATERIAL SERIALIZERS===============================================>
class RawMaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = RawMaterial
        fields = "__all__"
        read_only_fields = ("id", "created_at")


# ==================================================SUPPLIER SERIALIZERS=====================================================>
class SupplierSerializer(serializers.ModelSerializer):
    balance = serializers.SerializerMethodField()
    last_updated = serializers.SerializerMethodField()

    class Meta:
        model = Supplier
        fields = [
            "id", "supplier_code", "first_name", "last_name", 
            "business_name", "full_name", "phone", "address", 
            "email", "status", "balance", "last_updated", "created_at"
        ]
        read_only_fields = ("id", "supplier_code", "created_at")

    def get_balance(self, obj):
        last_entry = obj.ledger.order_by('-id').first()
        return float(last_entry.balance_after) if last_entry else 0.0

    def get_last_updated(self, obj):
        last_entry = obj.ledger.order_by('-id').first()
        return last_entry.created_at if last_entry else obj.created_at

    def validate_phone(self, value):
        if not value:
            return value
        
        # Check if phone already exists for another supplier
        queryset = Supplier.objects.filter(phone=value)
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        
        if queryset.exists():
            raise serializers.ValidationError("A supplier with this phone number already exists.")
        return value


# ================================================SUPPLIER LEDGER SERIALIZERS=================================================>
class SupplierLedgerSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source="supplier.full_name", read_only=True)
    supplier_code = serializers.CharField(source="supplier.supplier_code", read_only=True)

    class Meta:
        model = SupplierLedger
        fields = "__all__"
        read_only_fields = ("id", "created_at")




# ===================================================SUPPLIER PAYMENT SERIALIZERS============================================>
class SupplierPaymentSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source="supplier.full_name", read_only=True)
    account_name = serializers.CharField(source="account.name", read_only=True)
    method_name = serializers.CharField(source="method.name", read_only=True)
    staff_name = serializers.CharField(source="created_by.full_name", read_only=True)

    class Meta:
        model = SupplierPayment
        fields = "__all__"
        read_only_fields = ("id", "created_at", "vendor")

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Amount must be greater than zero.")
        return value


# ==================================================PURCHASE ITEM SERIALIZERS===============================================>
class PurchaseItemSerializer(serializers.ModelSerializer):
    item_name = serializers.SerializerMethodField()
    material_name = serializers.CharField(source="material.name", read_only=True)
    product_name = serializers.CharField(source="item.name", read_only=True)

    def get_item_name(self, obj):
        if getattr(obj, 'item', None):
            return obj.item.name
        if obj.material:
            return obj.material.name
        return "Unknown Item"

    class Meta:
        model = PurchaseItem
        fields = "__all__"
        read_only_fields = ("id", "created_at")


# ==================================================PURCHASE SERIALIZERS==================================================>
class PurchaseSerializer(serializers.ModelSerializer):
    supplier_name = serializers.SerializerMethodField()
    supplier_business_name = serializers.SerializerMethodField()

    # Nested items for READ
    items = PurchaseItemSerializer(many=True, read_only=True)
    supplier_phone = serializers.CharField(source="supplier.phone", read_only=True)
    staff_name = serializers.CharField(source="created_by.full_name", read_only=True, default="Admin")
    staff_full_name = serializers.SerializerMethodField()

    # Write-only field for creating/updating purchase items in one request
    items_data = serializers.ListField(
        child=serializers.DictField(),
        write_only=True,
        required=False
    )

    class Meta:
        model = Purchase
        fields = "__all__"
        read_only_fields = ("id", "created_at")
        
    def get_supplier_name(self, obj):
        if obj.supplier:
            return obj.supplier.full_name
        return "Unknown Supplier"

    def get_supplier_business_name(self, obj):
        if obj.supplier and obj.supplier.business_name:
            return obj.supplier.business_name
        return self.get_supplier_name(obj)

    def get_staff_full_name(self, obj):
        if obj.created_by:
            name = obj.created_by.get_full_name()
            return name if name.strip() else obj.created_by.username
        return "System Admin"

    def create(self, validated_data):
        from django.db import transaction
        items_data = validated_data.pop("items_data", [])
        
        with transaction.atomic():
            purchase = Purchase.objects.create(**validated_data)

            for item in items_data:
                PurchaseItem.objects.create(
                    purchase=purchase,
                    material_id=item.get("material"),
                    item_id=item.get("item") or item.get("product"),
                    quantity=item["quantity"],
                    unit_cost=item["unit_cost"],
                    subtotal=item["subtotal"],
                )
                
            # If purchase is completed, update ledger
            if purchase.status == 'Completed':
                from .models import SupplierLedger
                last_entry = SupplierLedger.objects.filter(supplier=purchase.supplier).order_by('-id').first()
                prev_balance = last_entry.balance_after if last_entry else 0
                new_balance = prev_balance + purchase.total_amount # Purchase adds to debt
                
                SupplierLedger.objects.create(
                    supplier=purchase.supplier,
                    transaction_type="Purchase",
                    inflow=purchase.total_amount,
                    outflow=0,
                    balance_after=new_balance,
                    reference_id=purchase.id,
                    description=f"Purchase No: {purchase.purchase_no}",
                )

            return purchase

    def update(self, instance, validated_data):
        # Disallow replacing items via update to protect ledger correctness
        if "items_data" in validated_data:
            raise serializers.ValidationError(
                "Purchase items cannot be modified after creation."
            )
        
        old_status = instance.status
        new_instance = super().update(instance, validated_data)
        
        # If status changed to Completed, update ledger
        if new_instance.status == 'Completed' and old_status != 'Completed':
            from .models import SupplierLedger
            last_entry = SupplierLedger.objects.filter(supplier=new_instance.supplier).order_by('-id').first()
            prev_balance = last_entry.balance_after if last_entry else 0
            new_balance = prev_balance + new_instance.total_amount
            
            SupplierLedger.objects.create(
                supplier=new_instance.supplier,
                transaction_type="Purchase",
                inflow=new_instance.total_amount,
                outflow=0,
                balance_after=new_balance,
                reference_id=new_instance.id,
                description=f"Purchase No: {new_instance.purchase_no}",
            )
            
        return new_instance

# ==================================================PURCHASE CART ITEM SERIALIZERS===============================================>
class PurchaseCartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="item.name", read_only=True)
    product_barcode = serializers.CharField(source="item.barcode", read_only=True)

    class Meta:
        model = PurchaseCartItem
        fields = "__all__"
        read_only_fields = ("id",)

    def to_internal_value(self, data):
        # Map frontend's 'product' to 'item'
        if 'product' in data:
            data['item'] = data.pop('product')
        return super().to_internal_value(data)

# ==================================================PURCHASE CART SESSION SERIALIZERS===============================================>
class PurchaseCartSessionSerializer(serializers.ModelSerializer):
    items = PurchaseCartItemSerializer(many=True, read_only=True)
    supplier_name = serializers.CharField(source="supplier.full_name", read_only=True)

    class Meta:
        model = PurchaseCartSession
        fields = "__all__"
        read_only_fields = ("id", "session_code", "created_at")


class SupplierFullDetailSerializer(SupplierSerializer):
    recent_purchases = serializers.SerializerMethodField()
    recent_payments = serializers.SerializerMethodField()
    total_purchases_amount = serializers.SerializerMethodField()
    total_payments_amount = serializers.SerializerMethodField()

    class Meta(SupplierSerializer.Meta):
        fields = SupplierSerializer.Meta.fields + [
            'recent_purchases', 'recent_payments', 
            'total_purchases_amount', 'total_payments_amount'
        ]

    def get_recent_purchases(self, obj):
        purchases = Purchase.objects.filter(supplier=obj).order_by('-created_at')[:10]
        return PurchaseSerializer(purchases, many=True).data

    def get_recent_payments(self, obj):
        payments = SupplierPayment.objects.filter(supplier=obj).order_by('-created_at')[:10]
        return SupplierPaymentSerializer(payments, many=True).data

    def get_total_purchases_amount(self, obj):
        from django.db.models import Sum
        return Purchase.objects.filter(supplier=obj, status='Completed').aggregate(total=Sum('total_amount'))['total'] or 0.0

    def get_total_payments_amount(self, obj):
        from django.db.models import Sum
        return SupplierPayment.objects.filter(supplier=obj).aggregate(total=Sum('amount'))['total'] or 0.0
