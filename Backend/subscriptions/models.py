from django.db import models
from vendors.models import Vendor
from django.utils import timezone
from datetime import timedelta

class SubscriptionPlan(models.Model):
    PLAN_CHOICES = (
        ('Normal', 'Normal'),
        ('Premium', 'Premium'),
    )
    name = models.CharField(max_length=50, choices=PLAN_CHOICES)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField(blank=True, null=True)
    is_premium = models.BooleanField(default=False)
    
    def __str__(self):
        return f"{self.name} - ₦{self.price}"

class VendorSubscription(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('rejected', 'Rejected'),
    )
    
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='subscriptions')
    plan = models.ForeignKey(SubscriptionPlan, on_delete=models.deletion.SET_NULL, null=True, related_name='subscribers')
    payment_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    start_date = models.DateTimeField(auto_now_add=True)
    end_date = models.DateTimeField(blank=True, null=True)
    is_active = models.BooleanField(default=False)
    
    def save(self, *args, **kwargs):
        # Calculate expiry. Standard duration is 30 days.
        if not self.end_date:
            self.end_date = timezone.now() + timedelta(days=30)
            
        # Admin confirmation magic logic
        if self.payment_status == 'confirmed':
            self.is_active = True
            
            if self.vendor:
                self.vendor.has_subscription = True
                self.vendor.subscription_type = self.plan.name if self.plan else None
                self.vendor.can_setup_shop = True
                self.vendor.save()
                
        elif self.payment_status in ['pending', 'rejected']:
            self.is_active = False
            # Check if vendor has other active subscriptions; if not, we shouldn't necessarily nullify
            # but usually, manual approval dictates exact state.
            
        super().save(*args, **kwargs)
        
    def __str__(self):
        return f"{self.vendor.business_name} - {self.plan.name if self.plan else 'Unknown Plan'} ({self.payment_status})"
