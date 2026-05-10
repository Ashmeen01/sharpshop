from django.db import models
from products.models import Product

# ===================================================ROW MATERIAL MODEL==================================================>
class RawMaterial(models.Model):
    name = models.CharField(max_length=200, unique=True, db_index=True)
    vendor = models.ForeignKey("vendors.Vendor", on_delete=models.deletion.CASCADE, related_name="raw_materials", null=True, blank=True)
    unit = models.CharField(max_length=50)  # e.g., kg, litre, pack, box
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["name"]),
        ]

    def __str__(self):
        return self.name

# ==================================================SUPPLIER MODEL==================================================>
class Supplier(models.Model):
    STATUS_CHOICES = (
        ("Active", "Active"),
        ("Inactive", "Inactive"),
    )

    vendor = models.ForeignKey("vendors.Vendor", on_delete=models.deletion.CASCADE, related_name="suppliers", null=True, blank=True)
    supplier_code = models.CharField(max_length=20, unique=True, db_index=True)
    first_name = models.CharField(max_length=100, db_index=True)
    last_name = models.CharField(max_length=100, db_index=True)
    business_name = models.CharField(max_length=200, null=True, blank=True, db_index=True)
    phone = models.CharField(max_length=20, null=True, blank=True, unique=True, db_index=True)
    address = models.TextField(null=True, blank=True)
    email = models.EmailField(null=True, blank=True, db_index=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Active", db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["first_name", "last_name"]
        indexes = [
            models.Index(fields=["supplier_code"]),
            models.Index(fields=["status"]),
            models.Index(fields=["first_name", "last_name"]),
        ]

    def save(self, *args, **kwargs):
        if not self.supplier_code:
            import random
            import string
            suffix = ''.join(random.choices(string.digits, k=5))
            self.supplier_code = f"SUP-{suffix}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.business_name or 'No Business'})"

    @property
    def full_name(self):
        name = f"{self.first_name} {self.last_name}".strip()
        if not name:
            return self.business_name or self.supplier_code
        return name

# ==================================================SUPPLIER LEDGER MODEL==================================================>
class SupplierLedger(models.Model):
    TRANSACTION_TYPES = (
        ("Purchase", "Purchase"),
        ("Payment", "Payment"),
        ("Adjustment", "Adjustment"),
        ("Void", "Void"),
    )

    supplier = models.ForeignKey(
        Supplier,
        on_delete=models.deletion.CASCADE,
        related_name="ledger",
        db_index=True
    )
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPES, db_index=True)
    reference_id = models.PositiveIntegerField(null=True, blank=True, db_index=True)
    inflow = models.DecimalField(max_digits=12, decimal_places=2, default=0)   
    outflow = models.DecimalField(max_digits=12, decimal_places=2, default=0)  
    balance_after = models.DecimalField(max_digits=12, decimal_places=2)
    description = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["id"]
        indexes = [
            models.Index(fields=["supplier", "id"]),
        ]

    def __str__(self):
        return f"{self.supplier.supplier_code} - {self.transaction_type}"

# ==================================================PURCHASE MODEL==================================================>
from django.conf import settings

class Purchase(models.Model):
    STATUS_CHOICES = (
        ("Pending", "Pending"),
        ("Completed", "Completed"),
        ("Cancelled", "Cancelled"),
    )

    supplier = models.ForeignKey(
        Supplier,
        on_delete=models.deletion.PROTECT,
        related_name="purchases",
        db_index=True
    )
    vendor = models.ForeignKey("vendors.Vendor", on_delete=models.deletion.CASCADE, related_name="purchases", null=True, blank=True)
    purchase_no = models.CharField(max_length=50, unique=True, db_index=True)
    supplier_invoice_no = models.CharField(max_length=100, null=True, blank=True, db_index=True)
    total_amount = models.DecimalField(max_digits=14, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending", db_index=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.deletion.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-id"]
        indexes = [
            models.Index(fields=["purchase_no"]),
            models.Index(fields=["supplier", "id"]),
        ]

    def __str__(self):
        return self.purchase_no

# ==================================================PURCHASE ITEM MODEL==================================================>
class PurchaseItem(models.Model):
    purchase = models.ForeignKey(Purchase, on_delete=models.deletion.CASCADE, related_name="items", db_index=True)
    material = models.ForeignKey(RawMaterial, on_delete=models.deletion.PROTECT, related_name="purchase_items", db_index=True, null=True, blank=True)
    product = models.ForeignKey(Product, on_delete=models.deletion.PROTECT, related_name="purchase_items", db_index=True, null=True, blank=True)
    quantity = models.DecimalField(max_digits=12, decimal_places=2)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2)
    subtotal = models.DecimalField(max_digits=14, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]
        indexes = [
            models.Index(fields=["purchase", "id"]),
            models.Index(fields=["material"]),
        ]

    def __str__(self):
        return f"{self.material.name if self.material else self.product.name} - {self.subtotal}"

# ==================================================PURCHASE CART SESSION MODEL==================================================>
class PurchaseCartSession(models.Model):
    STATUS_CHOICES = (
        ("Pending", "Pending"),
        ("Checked Out", "Checked Out"),
        ("Cancelled", "Cancelled"),
    )

    session_code = models.CharField(max_length=50, unique=True, db_index=True)
    vendor = models.ForeignKey("vendors.Vendor", on_delete=models.deletion.CASCADE, related_name="purchase_cart_sessions", null=True, blank=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name="purchase_cart_sessions")
    supplier = models.ForeignKey(Supplier, on_delete=models.deletion.CASCADE, related_name="purchase_cart_sessions", db_index=True)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending", db_index=True)
    supplier_invoice_no = models.CharField(max_length=100, null=True, blank=True, db_index=True)
    notes = models.TextField(null=True, blank=True)
    
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-id"]
        indexes = [
            models.Index(fields=["session_code"]),
            models.Index(fields=["supplier", "status"]),
        ]

    def __str__(self):
        return f"PurchaseCartSession {self.session_code} ({self.status})"

    def save(self, *args, **kwargs):
        if not self.session_code:
            import random, string
            suffix = ''.join(random.choices(string.digits, k=5))
            self.session_code = f"PCRT-{suffix}"
        super().save(*args, **kwargs)

# ==================================================PURCHASE CART ITEM MODEL==================================================>
class PurchaseCartItem(models.Model):
    cart_session = models.ForeignKey(PurchaseCartSession, on_delete=models.deletion.CASCADE, related_name="items", db_index=True)
    material = models.ForeignKey(RawMaterial, on_delete=models.deletion.SET_NULL, related_name="purchase_cart_items", db_index=True, null=True, blank=True)
    product = models.ForeignKey(Product, on_delete=models.deletion.SET_NULL, related_name="purchase_cart_items", db_index=True, null=True, blank=True)
    quantity = models.DecimalField(max_digits=12, decimal_places=2, default=1)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2)
    subtotal = models.DecimalField(max_digits=14, decimal_places=2)
    batch_no = models.CharField(max_length=100, null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["id"]
        indexes = [
            models.Index(fields=["cart_session"]),
        ]

    def __str__(self):
        return f"Purchase Item {self.id} for cart {self.cart_session.session_code}"


#===================================================SUPPLIER PAYMENT MODEL==================================================>
class SupplierPayment(models.Model):
    supplier = models.ForeignKey(
        "Supplier",
        on_delete=models.deletion.CASCADE,
        related_name="payments",
        db_index=True
    )
    vendor = models.ForeignKey("vendors.Vendor", on_delete=models.deletion.CASCADE, related_name="supplier_payments", null=True, blank=True)
    account = models.ForeignKey(
        "customers.AccountType",
        on_delete=models.deletion.PROTECT,
        related_name="supplier_payments",
        db_index=True
    )
    method = models.ForeignKey("customers.PaymentMethod", on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name="supplier_payments")
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    reference_no = models.CharField(max_length=50, null=True, blank=True, db_index=True)
    description = models.TextField(null=True, blank=True)
    created_by = models.ForeignKey("accounts.User", on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name="supplier_payments_created")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-id"]
        indexes = [
            models.Index(fields=["supplier", "id"]),
            models.Index(fields=["vendor"]),
            models.Index(fields=["account"]),
            models.Index(fields=["reference_no"]),
        ]

    def __str__(self):
        return f"Supplier Payment {self.id} - {self.supplier.supplier_code}"

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        
        # Calculate balance after for the ledger
        if is_new:
            from django.db import transaction
            with transaction.atomic():
                last_entry = SupplierLedger.objects.filter(supplier=self.supplier).order_by('-id').first()
                prev_balance = last_entry.balance_after if last_entry else 0
                new_balance = prev_balance - self.amount # Payment reduces debt
                
                super().save(*args, **kwargs)

                if not self.reference_no:
                    self.reference_no = f"PAY-{self.pk:04d}"
                    SupplierPayment.objects.filter(pk=self.pk).update(reference_no=self.reference_no)
                
                SupplierLedger.objects.create(
                    supplier=self.supplier,
                    transaction_type="Payment",
                    inflow=0,
                    outflow=self.amount,
                    balance_after=new_balance,
                    reference_id=self.id,
                    description=self.description or f"Supplier Payment Ref: {self.reference_no}",
                )
        else:
            super().save(*args, **kwargs)
