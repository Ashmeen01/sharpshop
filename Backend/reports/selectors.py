from django.db.models import Sum, Count, Avg, F, Q
from inventory.models import ShopSale, ShopSaleItem, InventoryMovement, Batch
from production.models import Production, ProductionExpense
from suppliers.models import Purchase, Supplier
from products.models import Product
from decimal import Decimal

def get_sales_data(vendor, start_date, end_date):
    """Retrieves aggregated sales data for a vendor within a date range."""
    return ShopSale.objects.filter(
        vendor=vendor,
        created_at__range=(start_date, end_date)
    )

def get_inventory_movements(vendor, start_date, end_date):
    """Retrieves inventory movements for a vendor within a date range."""
    return InventoryMovement.objects.filter(
        vendor=vendor,
        created_at__range=(start_date, end_date)
    )

def get_production_data(vendor, start_date, end_date):
    """Retrieves production runs for a vendor within a date range."""
    return Production.objects.filter(
        vendor=vendor,
        production_date__range=(start_date.date(), end_date.date())
    )

def get_purchase_data(vendor, start_date, end_date):
    """Retrieves purchases from suppliers for a vendor within a date range."""
    return Purchase.objects.filter(
        vendor=vendor,
        created_at__range=(start_date, end_date),
        status='Completed'
    )

def get_top_selling_products(vendor, start_date, end_date, limit=10):
    """Identifies the top selling products by quantity."""
    from inventory.models import ShopSaleItem
    return ShopSaleItem.objects.filter(
        sale__vendor=vendor,
        sale__created_at__range=(start_date, end_date)
    ).values(
        'product__name', 'product_id'
    ).annotate(
        total_qty=Sum('quantity'),
        total_revenue=Sum(F('quantity') * F('unit_price'))
    ).order_by('-total_qty')[:limit]

def get_low_stock_products(vendor):
    """Identifies products below their reorder level."""
    # Note: Assuming 'reorder_level' field exists or using a default
    return Product.objects.filter(
        vendor=vendor,
        quantity__lte=F('reorder_level')
    ).order_by('quantity')

def get_expired_batches(vendor):
    """Retrieves all expired batches for a vendor."""
    from django.utils import timezone
    return Batch.objects.filter(
        product__vendor=vendor,
        expiry_date__lt=timezone.now().date(),
        quantity_remaining__gt=0
    )
