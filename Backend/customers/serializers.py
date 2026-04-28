from rest_framework import serializers
from .models import Customer, Sale, SaleItem, Payment, CustomerLedger

class CustomerSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    balance = serializers.SerializerMethodField()

    class Meta:
        model = Customer
        fields = ['id', 'customer_code', 'first_name', 'last_name', 'name', 'phone_no', 'email_address', 'address', 'balance', 'status', 'created_at']
        extra_kwargs = {
            'customer_code': {'read_only': True}
        }

    def get_name(self, obj):
        return f"{obj.first_name} {obj.last_name}"

    def get_balance(self, obj):
        last_entry = obj.ledger.order_by('-id').first()
        return last_entry.balance_after if last_entry else 0

class SaleItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = SaleItem
        fields = '__all__'

class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True, read_only=True)
    class Meta:
        model = Sale
        fields = '__all__'

class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = '__all__'
