from django.contrib import admin
from .models import (
    InventoryCategory, Item, InventoryProductLink,
    ShopCustomer, ShopSale, ShopSaleItem, ShopPayment,
    Batch, InventoryMovement, Shelf, ShelfItem,
    ShelfAdjustmentHistory, MostSoldItemDaily
)

@admin.register(InventoryCategory)
class InventoryCategoryAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'vendor')
    search_fields = ('name', 'vendor__business_name')

@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'barcode', 'price', 'quantity', 'reorder_level', 'is_active', 'vendor')
    list_filter = ('is_active', 'vendor')
    search_fields = ('name', 'barcode', 'vendor__business_name')

@admin.register(InventoryProductLink)
class InventoryProductLinkAdmin(admin.ModelAdmin):
    list_display = ('id', 'inventory_item', 'online_product', 'sync_stock', 'sync_reports')
    list_filter = ('sync_stock', 'sync_reports')

@admin.register(ShopCustomer)
class ShopCustomerAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'phone', 'email', 'balance', 'vendor')
    search_fields = ('name', 'phone', 'email', 'vendor__business_name')

@admin.register(ShopSale)
class ShopSaleAdmin(admin.ModelAdmin):
    list_display = ('id', 'customer_name', 'total_amount', 'amount_paid', 'payment_method', 'vendor', 'created_at')
    list_filter = ('payment_method', 'vendor')
    search_fields = ('customer_name', 'vendor__business_name')

@admin.register(ShopSaleItem)
class ShopSaleItemAdmin(admin.ModelAdmin):
    list_display = ('id', 'sale', 'item', 'product_name', 'quantity', 'unit_price')

@admin.register(ShopPayment)
class ShopPaymentAdmin(admin.ModelAdmin):
    list_display = ('id', 'customer', 'amount', 'payment_method', 'vendor', 'created_at')
    list_filter = ('payment_method', 'vendor')

@admin.register(Batch)
class BatchAdmin(admin.ModelAdmin):
    list_display = ('id', 'item', 'batch_no', 'batch_type', 'quantity_produced', 'quantity_remaining', 'production_date', 'expiry_date')
    list_filter = ('batch_type', 'expiry_date')
    search_fields = ('batch_no', 'item__name')

@admin.register(InventoryMovement)
class InventoryMovementAdmin(admin.ModelAdmin):
    list_display = ('id', 'item', 'batch', 'movement_type', 'quantity_in', 'quantity_out', 'reference_id', 'created_at')
    list_filter = ('movement_type', 'created_at')
    search_fields = ('reference_id', 'item__name')

@admin.register(Shelf)
class ShelfAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'vendor', 'created_at')
    search_fields = ('name', 'vendor__business_name')

@admin.register(ShelfItem)
class ShelfItemAdmin(admin.ModelAdmin):
    list_display = ('id', 'shelf', 'item', 'quantity', 'price')
    list_filter = ('shelf__vendor',)

@admin.register(ShelfAdjustmentHistory)
class ShelfAdjustmentHistoryAdmin(admin.ModelAdmin):
    list_display = ('id', 'shelf_item', 'previous_quantity', 'new_quantity', 'adjusted_by', 'created_at')

@admin.register(MostSoldItemDaily)
class MostSoldItemDailyAdmin(admin.ModelAdmin):
    list_display = ('id', 'item', 'sale_date', 'quantity_sold', 'total_selling_price', 'total_margin')
    list_filter = ('sale_date', 'vendor')

