from django.db import models
from django.conf import settings
from vendors.models import Vendor, VendorShop

class Category(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "Categories"

    def __str__(self):
        return self.name

class Brand(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True, null=True)
    logo = models.ImageField(upload_to='brands/', blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class Product(models.Model):
    SOURCE_CHOICES = [
        ('dashboard', 'Dashboard'),
        ('whatsapp', 'WhatsApp'),
        ('admin', 'Admin'),
    ]
    PRODUCT_TYPE_CHOICES = [
        ('ecommerce', 'E-Commerce'),
        ('inventory', 'Inventory'),
    ]

    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='product_items')
    shop = models.ForeignKey(VendorShop, on_delete=models.deletion.CASCADE, related_name='products')
    category = models.ForeignKey(Category, on_delete=models.deletion.SET_NULL, null=True, related_name='products')
    brand = models.ForeignKey(Brand, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name='products')
    inventory_category = models.ForeignKey('inventory.InventoryCategory', on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name='inventory_products')
    name = models.CharField(max_length=255)
    
    # Identifiers
    barcode = models.CharField(max_length=100, blank=True, null=True)
    gtin = models.CharField(max_length=100, blank=True, null=True, help_text="Global Trade Item Number (UPC, EAN, JAN, ISBN)")
    mpn = models.CharField(max_length=100, blank=True, null=True, help_text="Manufacturer Part Number")
    
    # SEO & Details
    slug = models.SlugField(max_length=255, blank=True)
    description = models.TextField()
    CONDITION_CHOICES = [
        ('new', 'New'),
        ('used', 'Used'),
        ('refurbished', 'Refurbished'),
    ]
    condition = models.CharField(max_length=20, choices=CONDITION_CHOICES, default='new')
    price = models.DecimalField(max_digits=12, decimal_places=2)
    # Managed by Batch system in 'inventory'
    quantity = models.PositiveIntegerField(default=0)
    reorder_level = models.PositiveIntegerField(default=10)
    discount_percentage = models.PositiveIntegerField(default=0)
    fixed_discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    deal_start_date = models.DateTimeField(null=True, blank=True)
    deal_end_date = models.DateTimeField(null=True, blank=True)
    is_featured_product = models.BooleanField(default=False)
    is_deal_product = models.BooleanField(default=False)
    is_recommended_product = models.BooleanField(default=False)
    is_master_visible = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    product_type = models.CharField(max_length=20, choices=PRODUCT_TYPE_CHOICES, default='ecommerce')
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, default='dashboard')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        # Business Logic:
        # 1. If vendor has ANY active subscription (Standard) or Trial -> is_master_visible = True
        # 2. If uploaded by admin -> is_master_visible = True
        # 3. Only ecommerce products go to the master shop
        if (self.vendor.subscription_type in ['Standard', 'Normal', 'Free Trial', 'Trial'] or self.source == 'admin') and self.product_type == 'ecommerce':
            self.is_master_visible = True
        else:
            self.is_master_visible = False
        
        if not self.slug:
            from django.utils.text import slugify
            import uuid
            self.slug = slugify(self.name)
            if Product.objects.filter(slug=self.slug).exists():
                self.slug = f"{self.slug}-{uuid.uuid4().hex[:6]}"
            
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

    def get_deal_price(self):
        from django.utils import timezone
        now = timezone.now()
        # Check if deal is currently active
        if self.is_deal_product and self.deal_start_date and self.deal_end_date and self.deal_start_date <= now <= self.deal_end_date:
            if self.fixed_discount_amount > 0:
                return max(0, self.price - self.fixed_discount_amount)
            elif self.discount_percentage > 0:
                discount = (self.price * self.discount_percentage) / 100
                return max(0, self.price - discount)
        # Fallback to standard discount if any
        elif self.discount_percentage > 0:
            discount = (self.price * self.discount_percentage) / 100
            return max(0, self.price - discount)
        return self.price

    def get_savings(self):
        return self.price - self.get_deal_price()


    @property
    def total_stock(self):
        from django.db.models import Sum
        return self.batches.aggregate(total=Sum('quantity_remaining'))['total'] or 0

class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.deletion.CASCADE, related_name='images')
    image = models.ImageField(upload_to='products/')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Image for {self.product.name}"

class ProductVideo(models.Model):
    product = models.ForeignKey(Product, on_delete=models.deletion.CASCADE, related_name='videos')
    video = models.URLField(max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Video for {self.product.name}"

class ProductVariant(models.Model):
    product = models.ForeignKey(Product, on_delete=models.deletion.CASCADE, related_name='variants')
    size = models.CharField(max_length=50, blank=True, null=True)
    color = models.CharField(max_length=50, blank=True, null=True)
    quantity = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"{self.product.name} - {self.size}/{self.color}"
class ProductReview(models.Model):
    product = models.ForeignKey(Product, on_delete=models.deletion.CASCADE, related_name='reviews')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.deletion.CASCADE)
    rating = models.PositiveSmallIntegerField(default=5)
    comment = models.TextField()
    image = models.ImageField(upload_to='reviews/images/', blank=True, null=True)
    video = models.FileField(upload_to='reviews/videos/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Review for {self.product.name} by {self.user.username}"

class PromotionAnalytics(models.Model):
    EVENT_CHOICES = [
        ('view', 'View'),
        ('click', 'Click'),
        ('deal_click', 'Deal Click'),
    ]
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='promo_analytics')
    event_type = models.CharField(max_length=20, choices=EVENT_CHOICES)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    session_key = models.CharField(max_length=255, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "Promotion Analytics"

    def __str__(self):
        return f"{self.event_type} on {self.product.name} at {self.created_at}"

