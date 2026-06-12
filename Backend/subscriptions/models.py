from django.db import models
from django.conf import settings
from vendors.models import Vendor
from django.utils import timezone
from datetime import timedelta

class SubscriptionPlan(models.Model):
    PLAN_CHOICES = (
        ('Standard', 'Standard'),
    )
    name = models.CharField(max_length=50, choices=PLAN_CHOICES)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField(blank=True, null=True)
    is_premium = models.BooleanField(default=False)  # Legacy field, kept for compatibility
    
    def __str__(self):
        return f"{self.name} - ₦{self.price}"

class VendorSubscription(models.Model):
    STATUS_CHOICES = (
        ('Active', 'Active'),
        ('Pending', 'Pending'),
        ('Expired', 'Expired'),
        ('Cancelled', 'Cancelled'),
    )
    
    # New SaaS fields
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='subscriptions', null=True, blank=True)
    plan = models.ForeignKey(SubscriptionPlan, on_delete=models.SET_NULL, null=True, related_name='subscribers')
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    start_date = models.DateTimeField(default=timezone.now)
    expiry_date = models.DateTimeField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')
    
    # Backward compatibility fields
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name='subscriptions', null=True, blank=True)
    payment_status = models.CharField(max_length=20, default='pending')
    end_date = models.DateTimeField(blank=True, null=True)
    is_active = models.BooleanField(default=False)
    
    def save(self, *args, **kwargs):
        # Calculate expiry if not set. Standard duration is 30 days.
        if not self.expiry_date:
            self.expiry_date = self.start_date + timedelta(days=30)
            
        self.end_date = self.expiry_date
        
        # Sync compatibility status/is_active
        if self.status == 'Active':
            self.is_active = True
            self.payment_status = 'confirmed'
        elif self.status == 'Pending':
            self.is_active = False
            self.payment_status = 'pending'
        else:
            self.is_active = False
            self.payment_status = 'rejected'
            
        # Update vendor profile flags
        if self.vendor:
            if self.status == 'Active':
                self.vendor.has_subscription = True
                self.vendor.subscription_type = self.plan.name if self.plan else 'Paid'
                self.vendor.can_setup_shop = True
            else:
                # Check other active subscriptions
                other_active = VendorSubscription.objects.filter(
                    vendor=self.vendor,
                    status='Active'
                ).exclude(id=self.id).exists()
                
                if not other_active:
                    # Check free trial fallback
                    on_trial = False
                    if self.vendor.free_trial_claimed and self.vendor.free_trial_start_date:
                        expiry_date = self.vendor.free_trial_start_date + timedelta(days=30)
                        on_trial = expiry_date > timezone.now()
                        
                    if not on_trial:
                        self.vendor.has_subscription = False
                        self.vendor.subscription_type = None
            self.vendor.save()
            
        super().save(*args, **kwargs)
        
    def __str__(self):
        customer_email = self.customer.email if self.customer else (self.vendor.business_name if self.vendor else 'Unknown')
        return f"{customer_email} - {self.plan.name if self.plan else 'Unknown Plan'} ({self.status})"
