from rest_framework import serializers
from django.utils import timezone
from .models import (
    ShopCustomer, ShopSale, ShopSaleItem, ShopPayment, 
    Shelf, ShelfItem, ShelfAdjustmentHistory, InventoryCategory,
    Batch, InventoryMovement
)

# ================================== INVENTORY CATEGORY ==================================

class InventoryCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryCategory
        fields = '__all__'
        read_only_fields = ['id', 'vendor', 'created_at']

    def validate(self, data):
        name = data.get('name')
        if not name:
            return data
            
        request = self.context.get('request')
        if not request:
            return data
            
        from .views import get_vendor
        vendor = get_vendor(request.user)
        if not vendor:
            return data
            
        from .models import InventoryCategory
        qs = InventoryCategory.objects.filter(vendor=vendor, name__iexact=name)
        
        # If updating, exclude the current instance
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
            
        if qs.exists():
            raise serializers.ValidationError({"name": "A category with this name already exists for your shop."})
            
        return data

# ================================== CUSTOMERS ==================================

class ShopCustomerSerializer(serializers.ModelSerializer):
    total_sales = serializers.SerializerMethodField()
    total_paid = serializers.SerializerMethodField()

    class Meta:
        model = ShopCustomer
        fields = '__all__'
        read_only_fields = ['id', 'vendor', 'created_at']

    def get_total_sales(self, obj):
        from django.db.models import Sum, F
        res = obj.sales.aggregate(total=Sum(F('total_amount') - F('discount')))['total']
        return res or 0

    def get_total_paid(self, obj):
        from django.db.models import Sum
        # All payments (including those at sale time) are mirrored in the payments table
        paid_payments = obj.payments.aggregate(total=Sum('amount'))['total'] or 0
        return paid_payments

# ================================== SALES ==================================

class ShopSaleItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShopSaleItem
        fields = '__all__'

class ShopSaleSerializer(serializers.ModelSerializer):
    items = ShopSaleItemSerializer(many=True, read_only=True)
    balance_due = serializers.ReadOnlyField()

    class Meta:
        model = ShopSale
        fields = '__all__'
        read_only_fields = ['id', 'vendor', 'created_at']

# ================================== PAYMENTS ==================================

class ShopPaymentSerializer(serializers.ModelSerializer):
    customer_name = serializers.ReadOnlyField(source='customer.name')

    class Meta:
        model = ShopPayment
        fields = '__all__'
        read_only_fields = ['id', 'vendor', 'created_at']

# ================================== SHELF SYSTEM ==================================

class ShelfAdjustmentHistorySerializer(serializers.ModelSerializer):
    adjusted_by_name = serializers.ReadOnlyField(source='adjusted_by.full_name')

    class Meta:
        model = ShelfAdjustmentHistory
        fields = '__all__'

class ShelfItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')
    product_code = serializers.ReadOnlyField(source='product.barcode')
    # Pull from the master product record as requested
    quantity = serializers.ReadOnlyField(source='product.quantity')
    price = serializers.ReadOnlyField(source='product.price')

    class Meta:
        model = ShelfItem
        fields = '__all__'

class ShelfSerializer(serializers.ModelSerializer):
    items_count = serializers.SerializerMethodField()

    class Meta:
        model = Shelf
        fields = '__all__'
        read_only_fields = ['id', 'vendor', 'created_by', 'created_at']

    def get_items_count(self, obj):
        return obj.items.count()

# ================================== BATCH SYSTEM ==================================

class BatchSerializer(serializers.ModelSerializer):
    is_expired = serializers.BooleanField(read_only=True)
    days_to_expire = serializers.IntegerField(read_only=True)
    expiry_status = serializers.CharField(read_only=True)
    product_name = serializers.ReadOnlyField(source='product.name')

    class Meta:
        model = Batch
        fields = [
            'id', 'product', 'product_name', 'batch_no', 
            'quantity_produced', 'quantity_remaining', 
            'production_date', 'expiry_date', 
            'is_expired', 'days_to_expire', 'expiry_status', 
            'created_at' 
        ]
        read_only_fields = ['quantity_remaining', 'is_expired', 'days_to_expire', 'expiry_status', 'created_at' ]

    def validate(self, data):
        production_date = data.get('production_date')
        expiry_date = data.get('expiry_date')

        if expiry_date and production_date and expiry_date <= production_date:
            raise serializers.ValidationError(
                {"expiry_date": "Expiry date must be after production date."}
            )

        return data

class InventoryMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')
    batch_no = serializers.ReadOnlyField(source='batch.batch_no')

    class Meta:
        model = InventoryMovement
        fields = [
            'id', 'product', 'product_name', 'batch', 'batch_no',
            'movement_type', 'from_branch', 'to_branch', 'status', 
            'quantity_in', 'quantity_out', 'reference_id', 
            'created_by', 'created_at' 
        ]
        read_only_fields = ['id', 'created_at' ]

    def validate(self, data):
        quantity_in = float(data.get('quantity_in', 0))
        quantity_out = float(data.get('quantity_out', 0))
        batch = data.get('batch')
        movement_type = data.get('movement_type')

        if quantity_in > 0 and quantity_out > 0:
            raise serializers.ValidationError("Cannot have both quantity_in and quantity_out.")
        if quantity_in == 0 and quantity_out == 0:
            raise serializers.ValidationError("Either quantity_in or quantity_out must be greater than zero.")
        if quantity_in < 0 or quantity_out < 0:
            raise serializers.ValidationError("Quantities cannot be negative.")
        if batch and movement_type == 'sale':
            if batch.is_expired:
                raise serializers.ValidationError("Cannot sell from an expired batch.")
        if batch and quantity_out > 0:
            if quantity_out > float(batch.quantity_remaining):
                raise serializers.ValidationError(f"Insufficient stock in batch. Available: {batch.quantity_remaining}")
        return data

# ================================== MOST SOLD ANALYTICS ==================================
from .models import MostSoldItemDaily

class MostSoldItemDailySerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')

    class Meta:
        model = MostSoldItemDaily
        fields = [
            'id', 'product', 'product_name', 'sale_date', 
            'quantity_sold', 'total_cost_price', 'total_selling_price', 
            'total_discount', 'total_margin', 'last_sale', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
