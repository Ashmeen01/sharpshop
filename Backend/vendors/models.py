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
    is_featured = models.BooleanField(default=False)
    
    # Subscription status tracking
    has_completed_first_payment = models.BooleanField(default=False)
    is_shop_active = models.BooleanField(default=False)
    
    SUBSCRIPTION_STATUS_CHOICES = (
        ('Trial', 'Trial'),
        ('Pending Verification', 'Pending Verification'),
        ('Active', 'Active'),
        ('Expired', 'Expired'),
        ('Suspended', 'Suspended'),
        ('Inactive', 'Inactive'),
    )
    subscription_status = models.CharField(max_length=25, choices=SUBSCRIPTION_STATUS_CHOICES, default='Inactive')
    
    # Free trial tracking
    free_trial_claimed = models.BooleanField(default=False)
    free_trial_start_date = models.DateTimeField(null=True, blank=True)
    free_trial_expiry_date = models.DateTimeField(null=True, blank=True)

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

    # Added fields for Store Settings Upgrade (Phase 1)
    store_name = models.CharField(max_length=255, blank=True, null=True)
    store_logo = models.ImageField(upload_to='vendor_shops/logos/', blank=True, null=True)
    store_address = models.TextField(blank=True, null=True)
    store_phone = models.CharField(max_length=15, blank=True, null=True)
    store_email = models.EmailField(blank=True, null=True)
    store_website = models.URLField(blank=True, null=True)
    store_tagline = models.CharField(max_length=255, blank=True, null=True)

    def save(self, *args, **kwargs):
        # Synchronize shop_name and store_name
        if self.store_name:
            self.shop_name = self.store_name
        elif self.shop_name:
            self.store_name = self.shop_name

        # Synchronize logo and store_logo
        if self.store_logo:
            self.logo = self.store_logo
        elif self.logo:
            self.store_logo = self.logo

        # Synchronize phone and store_phone
        if self.store_phone:
            self.phone = self.store_phone
        elif self.phone:
            self.store_phone = self.phone

        # Synchronize email and store_email
        if self.store_email:
            self.email = self.store_email
        elif self.email:
            self.store_email = self.email

        # Synchronize address and store_address
        if self.store_address:
            self.address = self.store_address
        elif self.address:
            self.store_address = self.address

        super().save(*args, **kwargs)

    def __str__(self):
        return self.shop_name or "Unnamed Shop"


class ShopVisitor(models.Model):
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name='visitors')
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    session_key = models.CharField(max_length=255, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['vendor', 'created_at']),
        ]

    def __str__(self):
        return f"Visitor to {self.vendor.business_name} at {self.created_at}"

class BusinessAccessControl(models.Model):
    vendor = models.OneToOneField(Vendor, on_delete=models.CASCADE, related_name='access_control')
    ecommerce_enabled = models.BooleanField(default=True)
    inventory_enabled = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        from django.core.exceptions import ValidationError
        if not self.ecommerce_enabled and not self.inventory_enabled:
            raise ValidationError("At least one business solution must be enabled.")

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.vendor.business_name} Access Control"

