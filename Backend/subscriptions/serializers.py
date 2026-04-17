from rest_framework import serializers
from .models import SubscriptionPlan, VendorSubscription

class SubscriptionPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubscriptionPlan
        fields = '__all__'

class VendorSubscriptionSerializer(serializers.ModelSerializer):
    plan_name = serializers.CharField(source='plan.name', read_only=True)
    price = serializers.DecimalField(source='plan.price', max_digits=10, decimal_places=2, read_only=True)
    
    class Meta:
        model = VendorSubscription
        fields = ['id', 'plan', 'plan_name', 'price', 'payment_status', 'start_date', 'end_date', 'is_active']
        read_only_fields = ['vendor', 'payment_status', 'start_date', 'end_date', 'is_active']
