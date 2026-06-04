from django.db import models
from django.conf import settings
from vendors.models import Vendor
from orders.models import Order

class Payment(models.Model):
    TYPE_CHOICES = (
        ('order', 'Product Purchase'),
        ('subscription', 'Vendor Subscription'),
    )
    
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
    )

    PROVIDER_CHOICES = (
        ('monnify', 'Monnify'),
        ('opay', 'OPay'),
        ('manual', 'Manual Bank Transfer'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.deletion.CASCADE, related_name='payments')
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name='subscription_payments')
    order = models.ForeignKey(Order, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name='payments')
    
    payment_type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    provider = models.CharField(max_length=20, choices=PROVIDER_CHOICES, default='monnify')
    
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default='NGN')
    reference = models.CharField(max_length=100, unique=True)
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    payment_method = models.CharField(max_length=50, blank=True, null=True)
    
    gateway_response = models.JSONField(null=True, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.payment_type.upper()} - {self.reference} ({self.status})"

class SubscriptionTransaction(models.Model):
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name='subscription_transactions')
    plan_name = models.CharField(max_length=50)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    duration_days = models.PositiveIntegerField(default=30)
    starts_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    payment = models.ForeignKey(Payment, on_delete=models.deletion.CASCADE, related_name='subscription_details')

    def __str__(self):
        return f"{self.vendor.business_name} - {self.plan_name}"
