from django.db import models
from django.conf import settings
from django.utils import timezone
from vendors.models import Vendor, VendorShop
from products.models import Product

class InventoryCategory(models.Model):
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='inventory_categories')
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = "Inventory Categories"
        unique_together = ('vendor', 'name')

    def __str__(self):
        return f"{self.name} ({self.vendor.business_name})"


class Item(models.Model):
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='inventory_items')
    category = models.ForeignKey(InventoryCategory, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name='items')
    name = models.CharField(max_length=255)
    barcode = models.CharField(max_length=100, blank=True, null=True)
    price = models.DecimalField(max_digits=12, decimal_places=2) # Rate/unit price in inventory
    quantity = models.PositiveIntegerField(default=0) # cached total quantity
    reorder_level = models.PositiveIntegerField(default=10)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        old_name = None
        if not is_new:
            try:
                old_instance = Item.objects.get(pk=self.pk)  # type: ignore
                old_name = old_instance.name
            except Item.DoesNotExist:  # type: ignore
                pass
                
        super().save(*args, **kwargs)
        
        if not is_new and old_name != self.name:
            # Update the snapshot in ShopSaleItem so reports/tables reflect the new name
            ShopSaleItem.objects.filter(item=self).update(product_name=self.name)  # type: ignore

    def __str__(self):
        return str(self.name)


class InventoryProductLink(models.Model):
    inventory_item = models.ForeignKey(Item, on_delete=models.deletion.CASCADE, related_name='product_links')
    online_product = models.ForeignKey(Product, on_delete=models.deletion.CASCADE, related_name='inventory_links')
    sync_stock = models.BooleanField(default=True)
    sync_reports = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('inventory_item', 'online_product')

    def __str__(self):
        return f"{self.inventory_item.name} <-> {self.online_product.name}"


class ShopCustomer(models.Model):
    """Walk-in / physical shop customer registered by a vendor."""
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='shop_customers')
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

    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='shop_sales')
    customer = models.ForeignKey(ShopCustomer, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name='sales')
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
        return self.total_amount - self.discount - self.amount_paid  # type: ignore

    def __str__(self):
        return f"Sale #{self.id} – {self.customer_name or 'Walk-in'}"  # type: ignore


class ShopSaleItem(models.Model):
    """A single line item inside a ShopSale."""
    sale = models.ForeignKey(ShopSale, on_delete=models.deletion.CASCADE, related_name='items')
    item = models.ForeignKey(Item, on_delete=models.deletion.SET_NULL, null=True, blank=True)
    product_name = models.CharField(max_length=255)  # snapshot name
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=14, decimal_places=2)

    @property
    def total_price(self):
        return self.unit_price * self.quantity  # type: ignore

    def __str__(self):
        return f"{self.quantity}x {self.product_name}"


class ShopPayment(models.Model):
    """A standalone payment from a customer against their running balance."""
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('transfer', 'Bank Transfer'),
        ('card', 'Card'),
    ]

    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='shop_payments')
    customer = models.ForeignKey(ShopCustomer, on_delete=models.deletion.CASCADE, related_name='payments')
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='cash')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']



class Batch(models.Model):
    """Source of truth for stock. Items can have multiple batches."""
    item = models.ForeignKey(
        Item,
        on_delete=models.deletion.CASCADE,
        related_name='batches',
        null=True, blank=True
    )

    BATCH_TYPE_CHOICES = [
        ('purchase', 'Purchase'),
        ('production', 'Production'),
    ]
    batch_type = models.CharField(max_length=20, choices=BATCH_TYPE_CHOICES, default='purchase')
    batch_no = models.CharField(max_length=100, unique=True)
    # Production is optional for some entries (like supplier purchase)
    production_run = models.OneToOneField('production.Production', on_delete=models.deletion.PROTECT, related_name='batch', null=True, blank=True)

    quantity_produced = models.PositiveIntegerField()
    quantity_remaining = models.PositiveIntegerField()

    production_date = models.DateField(db_index=True)
    expiry_date = models.DateField(db_index=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['expiry_date']
        indexes = [
            models.Index(fields=['item', 'expiry_date']),
        ]

    def __str__(self):
        item_name = self.item.name if self.item else 'No Item'
        return f"{self.batch_no} - {item_name}"

    @classmethod
    def generate_next_batch_no(cls, batch_type):
        """
        Generates auto-incrementing batch numbers with prefixes.
        PURB-001, PURB-002... for purchases
        PROB-001, PROB-002... for production
        """
        prefix = "PURB" if batch_type == 'purchase' else "PROB"
        # Find the last batch number for this prefix
        last_batch = cls.objects.filter(batch_no__startswith=f"{prefix}-").order_by('-batch_no').first()  # type: ignore
        
        if not last_batch:
            return f"{prefix}-001"
            
        import re
        # Extract the numeric part from the end of the string
        match = re.search(r'-(\d+)$', last_batch.batch_no)
        if match:
            try:
                next_num = int(match.group(1)) + 1
                return f"{prefix}-{next_num:03d}"
            except ValueError:
                pass
                
        return f"{prefix}-001"

    @property
    def is_expired(self):
        return timezone.now().date() > self.expiry_date

    @property
    def days_to_expire(self):
        return (self.expiry_date - timezone.now().date()).days  # type: ignore

    @property
    def expiry_status(self):
        days = self.days_to_expire

        if days < 0:
            return "Expired"
        elif days <= 30:
            return "30 Days Warning"
        elif days <= 60:
            return "60 Days Warning"
        return "Safe"

class InventoryMovement(models.Model):
    MOVEMENT_TYPE = (
        ('production', 'Production'),
        ('purchase', 'Purchase / Stock In'),
        ('sale', 'Sale / Stock Out'),
        ('return', 'Return'),
        ('void', 'Void'),
        ('adjustment', 'Adjustment'),
        ('transfer', 'Transfer'),
    )

    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    )

    item = models.ForeignKey(Item, on_delete=models.deletion.PROTECT, related_name='inventory_movements_new', null=True, blank=True)
    batch = models.ForeignKey(Batch, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name='movements')
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='inventory_movements_new', null=True, blank=True)

    movement_type = models.CharField(max_length=20, choices=MOVEMENT_TYPE)
    
    # Branch to branch transfer fields
    from_branch = models.ForeignKey(VendorShop, on_delete=models.deletion.PROTECT, related_name='outgoing_transfers', null=True, blank=True)
    to_branch = models.ForeignKey(VendorShop, on_delete=models.deletion.PROTECT, related_name='incoming_transfers', null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')

    quantity_in = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    quantity_out = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    reference_id = models.CharField(max_length=100, null=True, blank=True)
    notes = models.TextField(blank=True)

    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.deletion.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=['item', 'created_at']),
            models.Index(fields=['movement_type', 'created_at']),
            models.Index(fields=['reference_id']),
        ]

    def __str__(self):
        item_name = self.item.name if self.item else 'No Item'
        return f"{self.movement_type} - {item_name} ({self.quantity_in or self.quantity_out})"


class Shelf(models.Model):
    """A physical shelf in the vendor's store."""
    name = models.CharField(max_length=50)
    description = models.TextField(blank=True, null=True)
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='shelves')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.deletion.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        unique_together = ('name', 'vendor')

    def save(self, *args, **kwargs):
        if self.name:
            self.name = str(self.name).strip()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Shelf {self.name} - {self.vendor.business_name}"


class ShelfItem(models.Model):
    """An item assigned to a specific shelf."""
    shelf = models.ForeignKey(Shelf, on_delete=models.deletion.CASCADE, related_name='items')
    item = models.ForeignKey(Item, on_delete=models.deletion.CASCADE, related_name='shelf_items', null=True, blank=True)
    quantity = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']
        unique_together = ('shelf', 'item')

    def __str__(self):
        item_name = self.item.name if self.item else 'No Item'
        return f"{item_name} on {self.shelf.name}"


class ShelfAdjustmentHistory(models.Model):
    """Tracks changes to shelf item quantities."""
    shelf_item = models.ForeignKey(ShelfItem, on_delete=models.deletion.CASCADE, related_name='adjustments')
    previous_quantity = models.DecimalField(max_digits=12, decimal_places=2)
    new_quantity = models.DecimalField(max_digits=12, decimal_places=2)
    adjusted_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.deletion.SET_NULL, null=True, blank=True)
    note = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        item_name = self.shelf_item.item.name if self.shelf_item.item else 'No Item'
        return f"Adj: {item_name} ({self.previous_quantity} -> {self.new_quantity})"


class CancellationLog(models.Model):
    """Tracks voided/cancelled transactions across the system."""
    TRANSACTION_TYPES = (
        ('sale', 'Sale'),
        ('purchase', 'Purchase'),
    )
    
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='cancellation_logs')
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPES)
    reference_id = models.CharField(max_length=100) # e.g. PUR-123 or INV-001
    reason = models.TextField(blank=True, null=True)
    cancelled_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.deletion.SET_NULL, null=True)
    cancelled_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-cancelled_at']
        indexes = [
            models.Index(fields=['transaction_type', 'reference_id']),
            models.Index(fields=['vendor', 'cancelled_at']),
        ]

class MostSoldItemDaily(models.Model):
    """Tracks aggregated daily sales for items to identify top performers."""
    item = models.ForeignKey(Item, on_delete=models.deletion.CASCADE, related_name='daily_analytics', null=True, blank=True)
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='most_sold_items')
    sale_date = models.DateField(db_index=True)
    quantity_sold = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_cost_price = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    total_selling_price = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    total_discount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    total_margin = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    last_sale = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-quantity_sold']
        unique_together = ('item', 'sale_date')
        indexes = [
            models.Index(fields=['vendor', 'sale_date']),
            models.Index(fields=['sale_date', '-quantity_sold']),
        ]

    def __str__(self):
        item_name = self.item.name if self.item else 'No Item'
        return f"{item_name} - {self.sale_date} ({self.quantity_sold})"

    def save(self, *args, **kwargs):
        # Always recalculate margin before saving: (Revenue - Discount) - Cost
        self.total_margin = (self.total_selling_price - self.total_discount) - self.total_cost_price  # type: ignore
        super().save(*args, **kwargs)
