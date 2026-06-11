from django.db import models
from django.conf import settings
from products.models import Product
from vendors.models import Vendor

class Order(models.Model):
    STATUS_CHOICES = (
        ('Pending', 'Pending'),
        ('Confirmed', 'Confirmed'),
        ('Collected', 'Collected'),
        ('Delivered', 'Delivered'),
        ('Cancelled', 'Cancelled'),
        ('Rejected', 'Rejected'),
    )
    
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='orders')
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.deletion.SET_NULL, null=True, related_name='orders')
    full_name = models.CharField(max_length=255)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    address = models.TextField(blank=True, null=True)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Order #{self.id} for {self.vendor.business_name}"

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        old_status = None
        
        if not is_new:
            try:
                old_instance = Order.objects.get(pk=self.pk)
                old_status = old_instance.status
            except Order.DoesNotExist:
                pass
                
        super().save(*args, **kwargs)
        
        # Deduct stock when the order is Confirmed
        if self.status == 'Confirmed' and old_status != 'Confirmed':
            from inventory.services import reduce_stock_fifo
            from inventory.models import InventoryProductLink
            
            for item in self.items.all():
                if item.product:
                    product = item.product
                    # 1. Deduct directly from online product quantity
                    product.quantity = max(0, product.quantity - item.quantity)
                    product.save(update_fields=['quantity'])
                    
                    # 2. If sync_stock is enabled, find linked inventory item and deduct using FIFO
                    link = InventoryProductLink.objects.filter(online_product=product, sync_stock=True).first()
                    if link:
                        reduce_stock_fifo(
                            user=self.vendor.user if hasattr(self.vendor, 'user') else None,
                            item=link.inventory_item,
                            quantity=item.quantity,
                            reference_id=f"Order-{self.id}"
                        )


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.deletion.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.deletion.SET_NULL, null=True)
    quantity = models.PositiveIntegerField(default=1)
    price = models.DecimalField(max_digits=12, decimal_places=2) # Price at time of order
    size = models.CharField(max_length=50, blank=True, null=True)
    color = models.CharField(max_length=50, blank=True, null=True)
    
    def __str__(self):
        return f"{self.quantity} x {self.product.name if self.product else 'Unknown Product'}"
