from rest_framework import serializers
from .models import ShopCustomer, ShopSale, ShopSaleItem, ShopPayment


class ShopSaleItemSerializer(serializers.ModelSerializer):
    total_price = serializers.ReadOnlyField()

    class Meta:
        model = ShopSaleItem
        fields = ['id', 'product', 'product_name', 'quantity', 'unit_price', 'total_price']


class ShopSaleSerializer(serializers.ModelSerializer):
    items = ShopSaleItemSerializer(many=True, read_only=True)
    balance_due = serializers.ReadOnlyField()

    class Meta:
        model = ShopSale
        fields = [
            'id', 'vendor', 'customer', 'customer_name', 'total_amount',
            'amount_paid', 'discount', 'payment_method', 'notes',
            'balance_due', 'items', 'created_at'
        ]
        read_only_fields = ['vendor']


class ShopPaymentSerializer(serializers.ModelSerializer):
    customer_name = serializers.ReadOnlyField(source='customer.name')

    class Meta:
        model = ShopPayment
        fields = ['id', 'vendor', 'customer', 'customer_name', 'amount', 'payment_method', 'notes', 'created_at']
        read_only_fields = ['vendor']


class ShopCustomerSerializer(serializers.ModelSerializer):
    total_purchases = serializers.SerializerMethodField()
    sale_count = serializers.SerializerMethodField()

    class Meta:
        model = ShopCustomer
        fields = ['id', 'vendor', 'name', 'phone', 'email', 'address', 'balance', 'total_purchases', 'sale_count', 'created_at']
        read_only_fields = ['vendor', 'balance']

    def get_total_purchases(self, obj):
        return sum(s.total_amount for s in obj.sales.all())

    def get_sale_count(self, obj):
        return obj.sales.count()
