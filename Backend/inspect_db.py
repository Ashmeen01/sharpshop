import os
import sys
import django

# Set up Django environment
sys.path.append(r'c:\SharpShop\Backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from customers.models import Sale, SaleItem

print("=== SALEITEM MODEL FIELDS ===")
print([f.name for f in SaleItem._meta.get_fields()])

print("\n=== CUSTOMER SALES ===")
for sale in Sale.objects.all()[:15]:
    print(f"Sale ID: {sale.id} | Invoice No: {sale.invoice_no} | Total: {sale.total_amount}")
    for si in sale.items.all():
        # Get product relation name dynamically
        product_name = "None"
        if hasattr(si, 'product') and si.product:
            product_name = si.product.name
        elif hasattr(si, 'item') and si.item:
            product_name = si.item.name
        print(f"  -> SaleItem ID: {si.id} | Product/Item: {product_name} | Qty: {si.quantity} | Price: {si.unit_price}")
