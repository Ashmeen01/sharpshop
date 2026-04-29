from rest_framework import serializers
from .models import Customer, Sale, SaleItem, Payment, CustomerLedger, AccountType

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

class AccountTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = AccountType
        fields = '__all__'

class PaymentSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.get_full_name', read_only=True)
    customer_phone = serializers.CharField(source='customer.phone_no', read_only=True)
    account_name = serializers.CharField(source='account_type.name', read_only=True)
    account_number = serializers.CharField(source='account_type.account_number', read_only=True)
    staff_name = serializers.SerializerMethodField()
    date_formatted = serializers.DateTimeField(source='created_at', format='%d-%b-%y', read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id', 'customer', 'customer_name', 'customer_phone', 
            'sale', 'account_type', 'account_name', 'account_number',
            'amount', 'reference_no', 'description', 
            'created_by', 'staff_name', 'created_at', 'date_formatted'
        ]
        extra_kwargs = {
            'reference_no': {'read_only': True},
            'created_by': {'read_only': True}
        }

    def get_staff_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return "System"
