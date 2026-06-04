from rest_framework import serializers
from .models import (
    Customer, Sale, SaleItem, Payment, CustomerLedger, 
    AccountType, CartSession, CartItem, TruckLoad, PaymentMethod
)
from vendors.models import VendorShop
from inventory.models import Item

class CustomerSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    balance = serializers.SerializerMethodField()

    class Meta:  # type: ignore
        model = Customer
        fields = ['id', 'vendor', 'customer_code', 'first_name', 'last_name', 'name', 'phone_no', 'email_address', 'address', 'balance', 'status', 'created_at']
        extra_kwargs = {
            'customer_code': {'read_only': True},
            'vendor': {'read_only': True}
        }

    def get_name(self, obj):
        return f"{obj.first_name} {obj.last_name}"

    def get_balance(self, obj):
        from .models import CustomerLedger
        last_entry = CustomerLedger.objects.filter(customer=obj).order_by('-id').first()
        return float(last_entry.balance_after) if last_entry else 0.0

class SaleItemSerializer(serializers.ModelSerializer):
    product_id = serializers.PrimaryKeyRelatedField(source='item', queryset=Item.objects.all())
    product_name = serializers.CharField(source='item.name', read_only=True)
    class Meta:  # type: ignore
        model = SaleItem
        fields = ['id', 'sale', 'product_id', 'product_name', 'batch_id', 'quantity', 'unit_price', 'subtotal']
        extra_kwargs = {
            'sale': {'read_only': True}
        }

class PaymentSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.get_full_name', read_only=True)
    customer_phone = serializers.CharField(source='customer.phone_no', read_only=True)
    account_name = serializers.CharField(source='account_type.name', read_only=True)
    account_number = serializers.CharField(source='account_type.account_number', read_only=True)
    payment_method = serializers.CharField(source='method.name', read_only=True)
    staff_name = serializers.SerializerMethodField()
    date_formatted = serializers.DateTimeField(source='created_at', format='%d-%b-%y', read_only=True)

    class Meta:  # type: ignore
        model = Payment
        fields = [
            'id', 'vendor', 'customer', 'customer_name', 'customer_phone', 
            'sale', 'account_type', 'account_name', 'account_number',
            'amount', 'method', 'payment_method', 'reference_no', 'description', 
            'created_by', 'staff_name', 'created_at', 'date_formatted'
        ]
        extra_kwargs = {
            'reference_no': {'read_only': True},
            'created_by': {'read_only': True},
            'vendor': {'read_only': True}
        }

    def get_staff_name(self, obj):
        if obj.created_by:
            return obj.created_by.full_name
        return "System"

class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)
    payments = PaymentSerializer(many=True, read_only=True)
    customer_name = serializers.CharField(source='customer.get_full_name', read_only=True)
    customer_phone = serializers.CharField(source='customer.phone_no', read_only=True)
    store_name = serializers.SerializerMethodField()
    staff_name = serializers.SerializerMethodField()
    staff_full_name = serializers.SerializerMethodField()
    payment_method_name = serializers.CharField(source='payment_method.name', read_only=True)
    account_type_name = serializers.CharField(source='account_type.name', read_only=True)

    class Meta:  # type: ignore
        model = Sale
        fields = [
            'id', 'vendor', 'customer', 'customer_name', 'customer_phone', 'store', 'store_name',
            'invoice_no', 'waybill_no', 'total_amount', 'amount_paid', 
            'discount', 'payment_method', 'payment_method_name', 'account_type', 'account_type_name', 'delivery_type', 
            'delivery_amount', 'status', 'items', 'payments', 'staff_name', 'staff_full_name', 'created_at'
        ]
        extra_kwargs = {
            'invoice_no': {'read_only': True},
            'waybill_no': {'read_only': True},
            'vendor': {'read_only': True}
        }

    def get_store_name(self, obj):
        if obj.store:
            return obj.store.name
        
        # Get shop name from the user who created the sale
        if obj.created_by and hasattr(obj.created_by, 'vendor_profile'):
            vendor = obj.created_by.vendor_profile
            if hasattr(vendor, 'shop'):
                return vendor.shop.shop_name
            
        return "Retail Store"

    def get_staff_name(self, obj):
        if obj.created_by:
            name = getattr(obj.created_by, 'full_name', '')
            if name and name.strip():
                return name
            return obj.created_by.email
        return "System"

    def get_staff_full_name(self, obj):
        return self.get_staff_name(obj)

    def create(self, validated_data):
        from django.db import transaction
        items_data = validated_data.pop('items', [])
        
        intended_status = validated_data.get('status', 'Draft')
        if intended_status == 'Confirmed':
            validated_data['status'] = 'Draft'
            
        try:
            with transaction.atomic():
                sale = Sale.objects.create(**validated_data)
                
                for item_data in items_data:
                    SaleItem.objects.create(sale=sale, **item_data)
                
                if intended_status == 'Confirmed':
                    sale.status = 'Confirmed'
                    sale.save()
                    
            return sale
        except ValueError as e:
            raise serializers.ValidationError({'detail': str(e)})

class AccountTypeSerializer(serializers.ModelSerializer):
    class Meta:  # type: ignore
        model = AccountType
        fields = ['id', 'vendor', 'name', 'account_number', 'description', 'created_at']
        extra_kwargs = {
            'vendor': {'read_only': True}
        }

class CustomerLedgerSerializer(serializers.ModelSerializer):
    class Meta:  # type: ignore
        model = CustomerLedger
        fields = "__all__"
        read_only_fields = ("balance_after", "created_at")

class CartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_price = serializers.DecimalField(source='product.price', max_digits=12, decimal_places=2, read_only=True)
    
    class Meta:  # type: ignore
        model = CartItem
        fields = '__all__'

class CartSessionSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    customer_name = serializers.CharField(source="customer.first_name", read_only=True)

    class Meta:  # type: ignore
        model = CartSession
        fields = '__all__'

class TruckLoadSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.get_full_name", read_only=True)
    
    class Meta:  # type: ignore
        model = TruckLoad
        fields = '__all__'

class PaymentMethodSerializer(serializers.ModelSerializer):
    class Meta:  # type: ignore
        model = PaymentMethod
        fields = ['id', 'name']

class CustomerFullDetailSerializer(CustomerSerializer):
    recent_sales = serializers.SerializerMethodField()
    recent_payments = serializers.SerializerMethodField()
    total_purchases = serializers.SerializerMethodField()
    total_payments = serializers.SerializerMethodField()

    class Meta(CustomerSerializer.Meta):
        fields = CustomerSerializer.Meta.fields + ['recent_sales', 'recent_payments', 'total_purchases', 'total_payments']

    def get_recent_sales(self, obj):
        sales = Sale.objects.filter(customer=obj).order_by('-created_at')[:10]
        return SaleSerializer(sales, many=True).data

    def get_recent_payments(self, obj):
        payments = Payment.objects.filter(customer=obj).order_by('-created_at')[:10]
        return PaymentSerializer(payments, many=True).data

    def get_total_purchases(self, obj):
        from django.db.models import Sum
        return Sale.objects.filter(customer=obj).aggregate(total=Sum('total_amount'))['total'] or 0.0

    def get_total_payments(self, obj):
        from django.db.models import Sum
        return Payment.objects.filter(customer=obj).aggregate(total=Sum('amount'))['total'] or 0.0


