import os
import django
import sys

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from products.models import Product
from inventory.models import Item, InventoryProductLink

def sync_products_to_inventory():
    products = Product.objects.all()
    created_count = 0
    for product in products:
        # Check if it's already linked
        if InventoryProductLink.objects.filter(online_product=product).exists():
            continue
            
        # Create inventory item
        item = Item.objects.create(
            vendor=product.vendor,
            name=product.name,
            barcode=product.barcode,
            price=product.price,
            quantity=product.quantity,
            reorder_level=product.reorder_level,
            is_active=product.is_active
        )
        
        # Link them
        InventoryProductLink.objects.create(
            inventory_item=item,
            online_product=product,
            sync_stock=False,
            sync_reports=True
        )
        created_count += 1
        print(f"Created Inventory Item for: {product.name}")
        
    print(f"Successfully synced {created_count} products to the inventory.")

if __name__ == '__main__':
    sync_products_to_inventory()
