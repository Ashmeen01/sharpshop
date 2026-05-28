from django.db import models
from django.conf import settings

class Vendor(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.deletion.CASCADE, related_name='vendor_profile')
    full_name = models.CharField(max_length=255)
    business_name = models.CharField(max_length=255)
    phone = models.CharField(max_length=15)
    state = models.CharField(max_length=100)
    local_government = models.CharField(max_length=100)
    address = models.TextField()
    is_verified = models.BooleanField(default=False)
    
    # Subscription status tracking
    has_subscription = models.BooleanField(default=False)
    subscription_type = models.CharField(max_length=20, blank=True, null=True)
    can_setup_shop = models.BooleanField(default=False)
    
    # Free trial tracking
    free_trial_claimed = models.BooleanField(default=False)
    free_trial_start_date = models.DateTimeField(null=True, blank=True)

    # Business/System Configuration Modes
    BUSINESS_MODE_CHOICES = [
        ('inventory_only', 'Inventory Only'),
        ('online_only', 'Online Store Only'),
        ('combined', 'Combined'),
    ]
    business_mode = models.CharField(max_length=20, choices=BUSINESS_MODE_CHOICES, default='combined')
    create_inventory_item_after_whatsapp_upload = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def email(self):
        return self.user.email

    def __str__(self):
        return self.business_name

class VendorShop(models.Model):
    vendor = models.OneToOneField(Vendor, on_delete=models.deletion.CASCADE, related_name='shop')
    shop_name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True)
    logo = models.ImageField(upload_to='vendor_shops/logos/', blank=True, null=True)
    phone = models.CharField(max_length=15, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    whatsapp_number = models.CharField(max_length=15, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.shop_name
