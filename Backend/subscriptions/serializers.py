from rest_framework import serializers
from .models import SubscriptionPlan, VendorSubscription

class SubscriptionPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubscriptionPlan
        fields = '__all__'

class VendorSubscriptionSerializer(serializers.ModelSerializer):
    plan_name = serializers.CharField(source='plan.name', read_only=True)
    price = serializers.DecimalField(source='plan.price', max_digits=10, decimal_places=2, read_only=True)
    vendor_name = serializers.CharField(source='vendor.business_name', read_only=True)
    customer_email = serializers.EmailField(source='customer.email', read_only=True)
    
    class Meta:
        model = VendorSubscription
        fields = [
            'id', 'customer', 'customer_email', 'plan', 'plan_name', 'price', 
            'amount_paid', 'start_date', 'expiry_date', 'status',
            'vendor_name', 'payment_status', 'end_date', 'is_active'
        ]
        read_only_fields = ['customer', 'start_date', 'expiry_date', 'status', 'is_active', 'payment_status']
