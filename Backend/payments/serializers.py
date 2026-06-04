from rest_framework import serializers
from .models import Payment, SubscriptionTransaction

class PaymentSerializer(serializers.ModelSerializer):
    user_name = serializers.ReadOnlyField(source='user.username')
    vendor_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Payment
        fields = [
            'id', 'user', 'user_name', 'vendor', 'vendor_name', 'order', 'payment_type', 
            'provider', 'amount', 'currency', 'reference', 'status', 
            'payment_method', 'paid_at', 'created_at', 'updated_at'
        ]

    def get_vendor_name(self, obj):
        if obj.payment_type == 'subscription' and obj.vendor:
            return obj.vendor.business_name
        elif obj.payment_type == 'order' and obj.order and obj.order.vendor:
            return obj.order.vendor.business_name
        return "N/A"

class SubscriptionTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubscriptionTransaction
        fields = '__all__'
