from django.db import models
from django.conf import settings
from vendors.models import Vendor
from orders.models import Order
from subscriptions.models import VendorSubscription

class Payment(models.Model):
    PAYMENT_TYPE_CHOICES = (
        ('ORDER_PAYMENT', 'Order Payment'),
        ('SUBSCRIPTION_PAYMENT', 'Subscription Payment'),
    )
    GATEWAY_CHOICES = (
        ('OPAY', 'OPay'),
        ('MONNIFY', 'Monnify'),
        ('MANUAL', 'Manual Bank Transfer'),
    )
    STATUS_CHOICES = (
        ('PENDING', 'Pending'),
        ('PROCESSING', 'Processing'),
        ('SUCCESS', 'Success'),
        ('FAILED', 'Failed'),
        ('CANCELLED', 'Cancelled'),
        ('REFUNDED', 'Refunded'),
    )
    METHOD_CHOICES = (
        ('CARD', 'Card'),
        ('BANK_TRANSFER', 'Bank Transfer'),
        ('WALLET', 'Wallet'),
        ('USSD', 'USSD'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='payments')
    order = models.ForeignKey(Order, on_delete=models.SET_NULL, null=True, blank=True, related_name='payments')
    subscription = models.ForeignKey(VendorSubscription, on_delete=models.SET_NULL, null=True, blank=True, related_name='payments')
    vendor = models.ForeignKey(Vendor, on_delete=models.SET_NULL, null=True, blank=True, related_name='subscription_payments') # keep for backward compatibility

    payment_type = models.CharField(max_length=30, choices=PAYMENT_TYPE_CHOICES)
    gateway = models.CharField(max_length=20, choices=GATEWAY_CHOICES, default='MONNIFY')
    provider = models.CharField(max_length=20, default='monnify') # compatibility field
    
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default='NGN')
    reference = models.CharField(max_length=100, unique=True, db_index=True)
    gateway_reference = models.CharField(max_length=100, null=True, blank=True, db_index=True)
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING', db_index=True)
    payment_method = models.CharField(max_length=20, choices=METHOD_CHOICES, blank=True, null=True)
    
    gateway_response = models.JSONField(null=True, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    
    proof_attachment = models.FileField(upload_to='payment_proofs/', null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.payment_type} - {self.reference} ({self.status})"


class SubscriptionTransaction(models.Model):
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name='subscription_transactions')
    plan_name = models.CharField(max_length=50)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    duration_days = models.PositiveIntegerField(default=30)
    starts_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='subscription_details')

    def __str__(self):
        return f"{self.vendor.business_name} - {self.plan_name}"


class WebhookLog(models.Model):
    gateway = models.CharField(max_length=20)
    event_type = models.CharField(max_length=100)
    payload = models.JSONField()
    processed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.gateway} - {self.event_type} (Processed: {self.processed})"


class Refund(models.Model):
    STATUS_CHOICES = (
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('PROCESSING', 'Processing'),
        ('REFUNDED', 'Refunded'),
        ('FAILED', 'Failed'),
        ('REJECTED', 'Rejected'),
    )
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='refunds')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    requested_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='requested_refunds')
    approved_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='approved_refunds')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Refund for {self.payment.reference} - {self.amount} ({self.status})"


class RefundAuditLog(models.Model):
    admin = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    admin_name = models.CharField(max_length=255)
    order_id = models.CharField(max_length=50)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    timestamp = models.DateTimeField(auto_now_add=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    reason = models.TextField()
    gateway_response = models.JSONField(null=True, blank=True)

    def __str__(self):
        return f"Audit log - Order {self.order_id} - Approved by {self.admin_name}"
