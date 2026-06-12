from rest_framework import serializers
from accounts.models import User
from vendors.models import Vendor
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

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
        from typing import Any, cast
        data = cast(dict[str, Any], super().validate(attrs))
        user = self.user
        if not user:
            raise serializers.ValidationError("Authentication failed.")
        
        user_data = {
            'full_name': getattr(user, 'full_name', ''),
            'is_vendor': getattr(user, 'is_vendor', False),
            'is_staff': getattr(user, 'is_staff', False),
            'email': getattr(user, 'email', ''),
            'phone_number': getattr(user, 'phone_number', '')
        }
        
        if getattr(user, 'is_vendor', False):
            try:
                if hasattr(user, 'vendor_profile'):
                    # Access Control Flags
                    if hasattr(user.vendor_profile, 'access_control'):
                        user_data['ecommerce_enabled'] = user.vendor_profile.access_control.ecommerce_enabled
                        user_data['inventory_enabled'] = user.vendor_profile.access_control.inventory_enabled
                    else:
                        user_data['ecommerce_enabled'] = True
                        user_data['inventory_enabled'] = True

                    if hasattr(user.vendor_profile, 'shop'):
                        user_data['shop_slug'] = user.vendor_profile.shop.slug
                        
                        logo_field = getattr(user.vendor_profile.shop, 'store_logo', None) or getattr(user.vendor_profile.shop, 'logo', None)
                        if logo_field and hasattr(logo_field, 'url'):
                            # Need absolute URL for frontend
                            request = self.context.get('request')
                            if request:
                                user_data['vendor_logo'] = request.build_absolute_uri(logo_field.url)
                            else:
                                user_data['vendor_logo'] = logo_field.url
            except:
                pass
                
        data['user'] = user_data
        return data

class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    email = serializers.EmailField(required=True, allow_blank=False)
    full_name = serializers.CharField(required=True, allow_blank=False)

    class Meta:  # type: ignore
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
        
        user = User.objects.create_user(  # type: ignore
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

    class Meta:  # type: ignore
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
        user = User.objects.create_user(  # type: ignore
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


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        if not User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("This email address is not registered.")
        return value


class VerifyResetOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp = serializers.CharField(max_length=5, min_length=5)


class ResetPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp = serializers.CharField(max_length=5, min_length=5)
    password = serializers.CharField(min_length=6, write_only=True)


from accounts.models import Notification, NotificationPreference, NewsletterSubscription

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'

class NotificationPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationPreference
        fields = ('email_enabled', 'sms_enabled', 'whatsapp_enabled', 'in_app_enabled')

class NewsletterSubscriptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsletterSubscription
        fields = '__all__'



