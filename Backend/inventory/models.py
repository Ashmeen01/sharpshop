from django.db import models
from django.conf import settings
from vendors.models import Vendor
from products.models import Product


class ShopCustomer(models.Model):
    """Walk-in / physical shop customer registered by a vendor."""
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name='shop_customers')
    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=30, blank=True)
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True)
    # Running balance: positive = customer owes money (debtor), negative = overpaid / credit
    balance = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.vendor.business_name})"


class ShopSale(models.Model):
    """An in-store sale transaction."""
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('transfer', 'Bank Transfer'),
        ('card', 'Card'),
        ('credit', 'Credit / Owe'),
    ]

    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name='shop_sales')
    customer = models.ForeignKey(ShopCustomer, on_delete=models.SET_NULL, null=True, blank=True, related_name='sales')
    customer_name = models.CharField(max_length=255, blank=True)  # snapshot in case customer is deleted
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    amount_paid = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='cash')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    @property
    def balance_due(self):
        return self.total_amount - self.discount - self.amount_paid

    def __str__(self):
        return f"Sale #{self.id} – {self.customer_name or 'Walk-in'}"


class ShopSaleItem(models.Model):
    """A single line item inside a ShopSale."""
    sale = models.ForeignKey(ShopSale, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    product_name = models.CharField(max_length=255)  # snapshot name
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=14, decimal_places=2)

    @property
    def total_price(self):
        return self.unit_price * self.quantity

    def __str__(self):
        return f"{self.quantity}x {self.product_name}"


class ShopPayment(models.Model):
    """A standalone payment from a customer against their running balance."""
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('transfer', 'Bank Transfer'),
        ('card', 'Card'),
    ]

    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name='shop_payments')
    customer = models.ForeignKey(ShopCustomer, on_delete=models.CASCADE, related_name='payments')
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='cash')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Payment ₦{self.amount} from {self.customer.name}"


class InventoryMovement(models.Model):
    MOVEMENT_TYPES = [
        ('purchase', 'Purchase / Stock In'),
        ('sale', 'Sale / Stock Out'),
        ('adjustment', 'Manual Adjustment'),
        ('return', 'Return'),
    ]

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='movements')
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name='inventory_movements', null=True, blank=True)
    movement_type = models.CharField(max_length=20, choices=MOVEMENT_TYPES)
    quantity = models.DecimalField(max_digits=12, decimal_places=2)
    reference_id = models.CharField(max_length=100, blank=True)  # invoice no or reference
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.product.name} - {self.movement_type} ({self.quantity})"

