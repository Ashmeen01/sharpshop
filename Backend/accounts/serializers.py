from rest_framework import serializers
from django.contrib.auth import get_user_model
from vendors.models import Vendor
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # Add custom claims
        token['full_name'] = user.full_name
        token['is_vendor'] = user.is_vendor
        token['is_staff'] = user.is_staff
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        user_data = {
            'full_name': self.user.full_name,
            'is_vendor': self.user.is_vendor,
            'is_staff': self.user.is_staff,
            'email': self.user.email
        }
        
        if self.user.is_vendor:
            try:
                if hasattr(self.user, 'vendor_profile') and hasattr(self.user.vendor_profile, 'shop'):
                    user_data['shop_slug'] = self.user.vendor_profile.shop.slug
            except:
                pass
                
        data['user'] = user_data
        return data

class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    email = serializers.EmailField(required=False, allow_blank=True, default='')
    full_name = serializers.CharField(required=False, allow_blank=True, default='')

    class Meta:
        model = User
        fields = ('email', 'full_name', 'phone_number', 'password')

    def validate(self, attrs):
        phone = attrs.get('phone_number')
        email = attrs.get('email')
        
        if phone and User.objects.filter(phone_number=phone).exists():
            raise serializers.ValidationError({"phone_number": "This phone number is already registered."})
            
        if email and User.objects.filter(email=email).exists():
            raise serializers.ValidationError({"email": "This email address is already in use."})
            
        return attrs

    def create(self, validated_data):
        phone = validated_data.get('phone_number') or None
        full_name = validated_data.get('full_name') or ''

        # Auto-generate a placeholder email from phone number if not provided
        email = validated_data.get('email') or ''
        if not email and phone:
            email = f"{phone}@sharpshop.local"
        
        user = User.objects.create_user(
            email=email,
            password=validated_data['password'],
            full_name=full_name,
            phone_number=phone
        )
        return user

class VendorRegistrationSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(write_only=True)
    password = serializers.CharField(write_only=True)
    
    # Vendor specific fields
    full_name = serializers.CharField()
    business_name = serializers.CharField()
    phone = serializers.CharField()
    state = serializers.CharField()
    local_government = serializers.CharField()
    address = serializers.CharField()

    class Meta:
        model = Vendor
        fields = ('email', 'password', 'full_name', 'business_name', 'phone', 'state', 'local_government', 'address')

    def validate(self, attrs):
        email = attrs.get('email')
        phone = attrs.get('phone')
        
        if email and User.objects.filter(email=email).exists():
            raise serializers.ValidationError({"email": "This email address is already registered."})
            
        if phone and User.objects.filter(phone_number=phone).exists():
            raise serializers.ValidationError({"phone": "This phone number is already registered."})
            
        return attrs

    def create(self, validated_data):
        email = validated_data.pop('email')
        password = validated_data.pop('password')
        full_name = validated_data['full_name']
        
        # 1. Create the base User
        user = User.objects.create_user(
            email=email,
            password=password,
            full_name=full_name,
            phone_number=validated_data.get('phone'),
            is_vendor=True
        )
        
        # 2. Create the Vendor profile
        vendor = Vendor.objects.create(
            user=user,
            **validated_data
        )
        return vendor

