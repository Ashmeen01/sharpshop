from rest_framework import serializers
from .models import Payment, SubscriptionTransaction

class PaymentSerializer(serializers.ModelSerializer):
    user_name = serializers.ReadOnlyField(source='user.username')
    
    class Meta:
        model = Payment
        fields = [
            'id', 'user', 'user_name', 'vendor', 'order', 'payment_type', 
            'provider', 'amount', 'currency', 'reference', 'status', 
            'payment_method', 'paid_at', 'created_at', 'updated_at'
        ]

class SubscriptionTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubscriptionTransaction
        fields = '__all__'
