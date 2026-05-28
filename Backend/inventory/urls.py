from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'shelves', views.ShelfViewSet, basename='shelf')
router.register(r'shelf-items', views.ShelfItemViewSet, basename='shelf-item')
router.register(r'categories', views.InventoryCategoryViewSet, basename='inventory-category')
router.register(r'items', views.ItemViewSet, basename='inventory-item')
router.register(r'product-links', views.InventoryProductLinkViewSet, basename='inventory-product-link')

urlpatterns = [
    path('report/inventory/', views.export_inventory_report, name='export_inventory_report'),
    path('', include(router.urls)),
    # Customers
    path('customers/', views.customer_list_create, name='shop_customers'),
    path('customers/<int:customer_id>/', views.customer_detail, name='shop_customer_detail'),

    # Sales
    path('sales/', views.sale_list_create, name='shop_sales'),

    # Payments
    path('payments/', views.payment_list_create, name='shop_payments'),

    # Debtors
    path('debtors/', views.debtor_list, name='shop_debtors'),

    # Summary
    path('summary/', views.inventory_summary, name='inventory_summary'),
    
    # Analytics
    path('analytics/', views.inventory_analytics, name='inventory_analytics'),
    path('most-sold/', views.most_sold_analytics, name='most_sold_analytics'),
    path('most-sold/pdf/', views.most_sold_items_pdf, name='most_sold_items_pdf'),

    # PDF Reports
    path('items/<int:item_id>/ledger-pdf/', views.item_ledger_pdf, name='item_ledger_pdf'),
    # Supplier Purchase
    path('supplier-purchase/', views.supplier_purchase, name='supplier_purchase'),
    path('supplier-purchase/<int:purchase_id>/void/', views.void_purchase, name='void_purchase'),
]
