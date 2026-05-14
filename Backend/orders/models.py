from django.db import models
from django.conf import settings
from products.models import Product
from vendors.models import Vendor

class Order(models.Model):
    STATUS_CHOICES = (
        ('Pending', 'Pending'),
        ('Confirmed', 'Confirmed'),
        ('Shipped', 'Shipped'),
        ('Delivered', 'Delivered'),
        ('Cancelled', 'Cancelled'),
    )
    
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='orders')
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.deletion.SET_NULL, null=True, related_name='orders')
    full_name = models.CharField(max_length=255)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    address = models.TextField()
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
            from inventory.models import InventoryMovement
            
            for item in self.items.all():
                if item.product:
                    # Check if movement already exists to prevent double deduction
                    movement_exists = InventoryMovement.objects.filter(
                        reference_id=f"Order-{self.id}",
                        product=item.product,
                        movement_type='sale'
                    ).exists()
                    
                    if not movement_exists:
                        reduce_stock_fifo(
                            user=self.customer,  # Can be None for guest checkout
                            product=item.product,
                            quantity=item.quantity,
                            reference_id=f"Order-{self.id}"
                        )
            
            # Update Daily Analytics
            from inventory.services import update_most_sold_daily
            update_most_sold_daily(self)


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.deletion.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.deletion.SET_NULL, null=True)
    quantity = models.PositiveIntegerField(default=1)
    price = models.DecimalField(max_digits=12, decimal_places=2) # Price at time of order
    size = models.CharField(max_length=50, blank=True, null=True)
    color = models.CharField(max_length=50, blank=True, null=True)
    
    def __str__(self):
        return f"{self.quantity} x {self.product.name if self.product else 'Unknown Product'}"
