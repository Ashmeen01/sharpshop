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
    inventory_category = models.ForeignKey('inventory.InventoryCategory', on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name='inventory_products')
    name = models.CharField(max_length=255)
    barcode = models.CharField(max_length=100, blank=True, null=True)
    slug = models.SlugField(max_length=255, blank=True)
    description = models.TextField()
    price = models.DecimalField(max_digits=12, decimal_places=2)
    # Managed by Batch system in 'inventory'
    quantity = models.PositiveIntegerField(default=0)
    reorder_level = models.PositiveIntegerField(default=10)
    discount_percentage = models.PositiveIntegerField(default=0)
    is_master_visible = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    product_type = models.CharField(max_length=20, choices=PRODUCT_TYPE_CHOICES, default='ecommerce')
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, default='dashboard')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        # Business Logic:
        # 1. If vendor subscription = Premium or Trial -> is_master_visible = True
        # 2. If uploaded by admin -> is_master_visible = True
        # 3. Only ecommerce products go to the master shop
        if (self.vendor.subscription_type in ['Premium', 'Trial'] or self.source == 'admin') and self.product_type == 'ecommerce':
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
