from django.db import models, transaction
from django.contrib.auth import get_user_model
from products.models import Product
from inventory.services import reduce_stock_fifo
from customers.ledger_service import add_customer_ledger_entry
from customers.id_generators import generate_next_code

from vendors.models import Vendor

User = get_user_model()

# ============================CUSTOMER MODEL==================================>
class Customer(models.Model):
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name="customers", null=True, blank=True)
    STATUS_CHOICES = (
        ("Active", "Active"),
        ("Inactive", "Inactive"),
    )

    customer_code = models.CharField(max_length=20, unique=True, blank=True)
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    phone_no = models.CharField(max_length=15)
    email_address = models.EmailField(unique=True)
    address = models.TextField()
    city = models.CharField(max_length=50, blank=True)
    state = models.CharField(max_length=50, blank=True)
    gender = models.CharField(max_length=10, choices=(("Male", "Male"), ("Female", "Female"), ("Other", "Other")), blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    credit_limit = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Active")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.customer_code} - {self.first_name} {self.last_name}"

    def get_full_name(self):
        return f"{self.first_name} {self.last_name}"

    def save(self, *args, **kwargs):
        if not self.customer_code:
            self.customer_code = generate_next_code("CUS", Customer, "customer_code")
        super().save(*args, **kwargs)

# ============================CUSTOMER LEDGEER MODEL==================================>
class CustomerLedger(models.Model):
    TRANSACTION_TYPES = (
        ("Invoice", "Invoice"),
        ("Payment", "Payment"),
        ("Adjustment", "Adjustment"),
        ("Void", "Void"),
    )

    customer = models.ForeignKey(Customer, on_delete=models.deletion.CASCADE, related_name="ledger", db_index=True)
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPES, db_index=True)
    reference_id = models.PositiveIntegerField(null=True, blank=True)
    inflow = models.DecimalField(max_digits=12, decimal_places=2, default=0)   
    outflow = models.DecimalField(max_digits=12, decimal_places=2, default=0)  
    balance_after = models.DecimalField(max_digits=12, decimal_places=2)
    description = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["id"]
        indexes = [
            models.Index(fields=["customer", "id"]),  
        ]

    def __str__(self):
        return f"{self.customer.customer_code} - {self.transaction_type}"



# ==================================================CART SESSION MODEL==================================================>
class CartSession(models.Model):
    STATUS_CHOICES = (
        ("Pending", "Pending"),
        ("Checked Out", "Checked Out"),
        ("Cancelled", "Cancelled"),
    )

    session_code = models.CharField(max_length=50, unique=True, db_index=True)
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name="cart_sessions", null=True, blank=True)
    user = models.ForeignKey(User, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name="cart_sessions")
    customer = models.ForeignKey("Customer", on_delete=models.deletion.CASCADE, related_name="cart_sessions", db_index=True)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending", db_index=True)
    
    delivery_type = models.CharField(
        max_length=20, 
        choices=(("self-collection", "Self Collection"), ("on-delivery", "On Delivery")), 
        default="self-collection"
    )
    delivery_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-id"]
        indexes = [
            models.Index(fields=["session_code"]),
            models.Index(fields=["customer", "status"]),
        ]

    def __str__(self):
        return f"CartSession {self.session_code} ({self.status})"

    def save(self, *args, **kwargs):
        if not self.session_code:
            self.session_code = generate_next_code("CRT", CartSession, "session_code")
        super().save(*args, **kwargs)


# ==================================================CART ITEM MODEL==================================================>
class CartItem(models.Model):
    cart_session = models.ForeignKey(CartSession, on_delete=models.deletion.CASCADE, related_name="items", db_index=True)
    product = models.ForeignKey(Product, on_delete=models.deletion.CASCADE, related_name="cart_items", db_index=True, null=True, blank=True)
    quantity = models.DecimalField(max_digits=12, decimal_places=2, default=1)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        ordering = ["id"]
        indexes = [
            models.Index(fields=["cart_session", "product_id"]),
        ]

    def __str__(self):
        return f"Item {self.product.name} x {self.quantity}"


# ==================================================SALES MODEL==================================================>
class Sale(models.Model):
    STATUS_CHOICES = (
        ("Draft", "Draft"),
        ("Confirmed", "Confirmed"),
        ("Cancelled", "Cancelled"),
        ("Refunded", "Refunded"),
        ("Voided", "Voided"),
    )

    customer = models.ForeignKey("Customer", on_delete=models.deletion.CASCADE, related_name="sales", db_index=True)
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name="shop_sales_legacy", null=True, blank=True)
    store = models.ForeignKey("store.Store", on_delete=models.deletion.PROTECT, related_name="sales", null=True)

    invoice_no = models.CharField(max_length=50, unique=True, db_index=True)
    waybill_no = models.CharField(max_length=50, null=True, blank=True, db_index=True)

    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    PAYMENT_METHOD_CHOICES = [
        ('Cash Payment', 'Cash Payment'),
        ('Bank Transfer', 'Bank Transfer'),
        ('Card Payment', 'Card Payment'),
        # ('Credit Account', 'Credit Account'),
    ]
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='Cash Payment')
    account_type = models.ForeignKey("AccountType", on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name="sales")
    
    delivery_type = models.CharField(
        max_length=20, 
        choices=(("self-collection", "Self Collection"), ("on-delivery", "On Delivery")), 
        default="self-collection"
    )
    delivery_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Draft", db_index=True)

    created_by = models.ForeignKey(User, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name="sales_created")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    void_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-id"]
        indexes = [
            models.Index(fields=["customer", "invoice_no"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return f"Sale {self.invoice_no} ({self.customer.customer_code})"

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        if not self.invoice_no:
            self.invoice_no = generate_next_code("INV", Sale, "invoice_no")
        if not self.waybill_no and self.delivery_type == "on-delivery":
            self.waybill_no = generate_next_code("WAY", Sale, "waybill_no")
            
        old_status = None
        if not is_new:
            try:
                old_instance = Sale.objects.get(pk=self.pk)
                old_status = old_instance.status
            except Sale.DoesNotExist:
                pass
        
        super().save(*args, **kwargs)

        if is_new:
            from logistics.models import LogisticsOrder
            LogisticsOrder.objects.create(sale=self, status="pending")

        # Record ledger entry when confirmed
        if self.status == "Confirmed" and old_status != "Confirmed":
            # Check if ledger entry already exists to avoid duplicates
            if not CustomerLedger.objects.filter(customer=self.customer, reference_id=self.id, transaction_type="Invoice").exists():
                add_customer_ledger_entry(
                    customer_id=self.customer.id,
                    transaction_type="Invoice",
                    inflow=0,
                    outflow=self.total_amount - self.discount,
                    reference_id=self.id,
                    description=f"Invoice: {self.invoice_no}"
                )
            
            # Record payment if amount_paid > 0
            if self.amount_paid > 0:
                if not Payment.objects.filter(sale=self).exists():
                    from .models import PaymentMethod
                    pm_obj = PaymentMethod.objects.filter(name=self.payment_method).first()
                    
                    initial_amount = self.amount_paid
                    # Temporarily set to 0 so the Payment.save() can increment it correctly without double counting
                    Sale.objects.filter(id=self.id).update(amount_paid=0)
                    
                    Payment.objects.create(
                        vendor=self.vendor,
                        customer=self.customer,
                        sale=self,
                        method=pm_obj,
                        account_type=self.account_type,
                        amount=initial_amount,
                        description=f"Payment for Invoice {self.invoice_no} ({self.payment_method})",
                        created_by=self.created_by
                    )
                    # Refresh from DB to get the new amount_paid
                    self.refresh_from_db()
            
            # Update most sold daily analytics
            self.refresh_from_db()
            from inventory.services import update_most_sold_daily
            update_most_sold_daily(self)
            
            # Deduct stock for all items in this sale
            from inventory.models import InventoryMovement
            for item in self.items.all():
                if item.product_id:
                    # Note: product_id here is the FK object in this model
                    product_obj = item.product_id
                    if not InventoryMovement.objects.filter(reference_id=self.invoice_no, product=product_obj, movement_type='sale').exists():
                        reduce_stock_fifo(
                            user=self.created_by,
                            product=product_obj,
                            quantity=item.quantity,
                            store_id=self.store_id,
                            reference_id=self.invoice_no
                        )


class SaleItem(models.Model):
    sale = models.ForeignKey(Sale, on_delete=models.deletion.CASCADE, related_name="items", db_index=True)
    product_id = models.ForeignKey(Product, on_delete=models.deletion.SET_NULL, null=True, blank=True, db_index=True)
    batch_id = models.PositiveIntegerField(null=True, blank=True, db_index=True)
    quantity = models.DecimalField(max_digits=12, decimal_places=2)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        ordering = ["id"]
        indexes = [
            models.Index(fields=["sale", "product_id"]),
        ]

    def __str__(self):
        return f"{self.product_id.name if self.product_id else 'Unknown'} Qty {self.quantity}"
 
# ===================================================ACCOUNT TYPE MODEL==================================================>
class AccountType(models.Model):
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name="account_types", null=True, blank=True)
    name = models.CharField(max_length=100, db_index=True)
    account_number = models.CharField(max_length=50, null=True, blank=True)
    description = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["name"]),
        ]

    def __str__(self):
        if self.account_number:
            return f"{self.name} ({self.account_number})"
        return self.name

# ===================================================PAYMENT METHOD MODEL (DEPRECATED)==================================================>
class PaymentMethod(models.Model):
    name = models.CharField(max_length=50, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["name"]),
        ]

    def __str__(self):
        return self.name

# ==================================================PAYMENT MODEL==================================================>
class Payment(models.Model):
    vendor = models.ForeignKey(Vendor, on_delete=models.deletion.CASCADE, related_name="payments", null=True, blank=True)
    customer = models.ForeignKey( "Customer", on_delete=models.deletion.CASCADE, related_name="payments", db_index=True)
    sale = models.ForeignKey("Sale", on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name="payments")
    method = models.ForeignKey(PaymentMethod, on_delete=models.deletion.SET_NULL, related_name="payments", null=True, blank=True, db_index=True)
    account_type = models.ForeignKey(AccountType, on_delete=models.deletion.PROTECT, related_name="payments", null=True, blank=True, db_index=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    reference_no = models.CharField(max_length=50, null=True, blank=True, db_index=True)
    description = models.TextField(null=True, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name="payments_created")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-id"]
        indexes = [
            models.Index(fields=["customer", "id"]),
            models.Index(fields=["method"]),
            models.Index(fields=["account_type"]),
        ]

    def __str__(self):
        return f"Payment {self.id} - {self.customer.customer_code}"

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        if not self.account_type_id:
            # Try to find "Cash" or default to first available for this vendor
            cash_account = AccountType.objects.filter(vendor=self.vendor, name__icontains="Cash").first()
            if cash_account:
                self.account_type_id = cash_account.id
            else:
                first_account = AccountType.objects.filter(vendor=self.vendor).first()
                if first_account:
                    self.account_type_id = first_account.id
        
        super().save(*args, **kwargs)
        
        if is_new and not self.reference_no:
            self.reference_no = f"TRN-{self.pk:04d}"
            Payment.objects.filter(pk=self.pk).update(reference_no=self.reference_no)

        if is_new:
            # Insert into customer ledger using centralized service
            add_customer_ledger_entry(
                customer_id=self.customer.id,
                transaction_type="Payment",
                inflow=self.amount,
                outflow=0,
                reference_id=self.id,
                description=self.description or f"Payment Ref: {self.reference_no}"
            )

            # Update the linked sale's amount_paid if applicable
            if self.sale:
                from django.db.models import F
                # Use update() to be atomic and avoid recursion
                net_total = self.sale.total_amount - (self.sale.discount or 0)
                Sale.objects.filter(id=self.sale.id).update(amount_paid=F('amount_paid') + self.amount)
                
                # Refresh and check status
                self.sale.refresh_from_db()
                if self.sale.amount_paid >= net_total:
                    self.sale.status = "Paid"
                else:
                    self.sale.status = "Part-Payment"
                self.sale.save(update_fields=['status'])

# ==================================================TRUCK LOAD MODEL==================================================>
class TruckLoad(models.Model):
    STATUS_CHOICES = (
        ("Pending", "Pending"),
        ("Loading", "Loading"),
        ("Departed", "Departed"),
        ("Delivered", "Delivered"),
        ("Cancelled", "Cancelled"),
    )

    customer = models.ForeignKey(Customer, on_delete=models.deletion.CASCADE, related_name="truck_loads")
    saleorder = models.ForeignKey(Sale, on_delete=models.deletion.SET_NULL, null=True, blank=True, related_name="truck_loads")
    truck_no = models.CharField(max_length=50)
    driver_name = models.CharField(max_length=100)
    driver_phone = models.CharField(max_length=20, null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending")
    notes = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Truck {self.truck_no} for {self.customer.customer_code}"

