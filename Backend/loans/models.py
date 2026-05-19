from django.db import models
from django.contrib.auth import get_user_model
from vendors.models import Vendor
from customers.models import AccountType

User = get_user_model()

class Borrower(models.Model):
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name="borrowers")
    full_name = models.CharField(max_length=255)
    phone_number = models.CharField(max_length=20)
    address = models.TextField(blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    guarantor_name = models.CharField(max_length=255, blank=True, null=True)
    guarantor_phone = models.CharField(max_length=20, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.full_name

class LoanTransaction(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('partial', 'Partial'),
        ('completed', 'Completed'),
        ('overdue', 'Overdue'),
    )

    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name="loans")
    borrower = models.ForeignKey(Borrower, on_delete=models.CASCADE, related_name="loans")
    account_removed_from = models.ForeignKey(AccountType, on_delete=models.PROTECT, related_name="loans_given")
    transaction_reference = models.CharField(max_length=100, unique=True, db_index=True)
    amount_given = models.DecimalField(max_digits=14, decimal_places=2)
    amount_returned = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    remaining_balance = models.DecimalField(max_digits=14, decimal_places=2)
    description = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="loans_created")
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="loans_approved")
    
    date_given = models.DateField()
    due_date = models.DateField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.transaction_reference} - {self.borrower.full_name}"

class LoanRepayment(models.Model):
    loan_transaction = models.ForeignKey(LoanTransaction, on_delete=models.CASCADE, related_name="repayments")
    amount_paid = models.DecimalField(max_digits=14, decimal_places=2)
    payment_method = models.ForeignKey(AccountType, on_delete=models.PROTECT, related_name="loan_repayments")
    received_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="repayments_received")
    notes = models.TextField(blank=True, null=True)
    payment_date = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-payment_date']

    def __str__(self):
        return f"Repayment {self.id} for {self.loan_transaction.transaction_reference}"
