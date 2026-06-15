from rest_framework import serializers
from .models import PlatformSettings, VendorSubscription

class PlatformSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformSettings
        fields = '__all__'

class VendorSubscriptionSerializer(serializers.ModelSerializer):
    vendor_name = serializers.CharField(source='vendor.business_name', read_only=True)
    customer_email = serializers.EmailField(source='customer.email', read_only=True)
    
    class Meta:
        model = VendorSubscription
        fields = [
            'id', 'customer', 'customer_email',
            'amount_paid', 'start_date', 'expiry_date', 'status',
            'vendor_name', 'payment_status', 'end_date', 'is_active'
        ]
        read_only_fields = ['customer', 'start_date', 'expiry_date', 'status', 'is_active', 'payment_status']
