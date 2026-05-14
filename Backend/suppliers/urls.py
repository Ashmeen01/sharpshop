from django.urls import path
from . import views

urlpatterns = [
    # Raw Materials
    path('materials/', views.RawMaterialListCreateView.as_view(), name='material-list'),
    path('materials/<int:pk>/', views.RawMaterialDetailView.as_view(), name='material-detail'),

    # Suppliers
    path('list/', views.SupplierListCreateView.as_view(), name='supplier-list'),
    path('list/<int:pk>/', views.SupplierDetailView.as_view(), name='supplier-detail'),
    path('list/<int:supplier_id>/statement/', views.generate_supplier_statement_pdf, name='supplier-statement'),
    path('ledger/<int:supplier_id>/', views.SupplierLedgerView.as_view(), name='supplier-ledger'),

    # Purchases
    path('purchases/', views.PurchaseListCreateView.as_view(), name='purchase-list'),
    path('purchases/<int:pk>/', views.PurchaseDetailView.as_view(), name='purchase-detail'),
    path('purchases/<int:purchase_id>/pdf/', views.generate_purchase_details_pdf, name='purchase-pdf'),

    # Supplier Payments
    path('payments/', views.SupplierPaymentListCreateView.as_view(), name='supplier-payment-list'),
    path('payments/<int:pk>/', views.SupplierPaymentDetailView.as_view(), name='supplier-payment-detail'),

    # Purchase Carts
    path('cart-sessions/', views.PurchaseCartSessionListCreateView.as_view(), name='purchase-cart-list'),
    path('cart-sessions/<int:pk>/', views.PurchaseCartSessionDetailView.as_view(), name='purchase-cart-detail'),
    path('cart-items/', views.PurchaseCartItemListCreateView.as_view(), name='purchase-cart-item-list'),
    path('cart-items/<int:pk>/', views.PurchaseCartItemDetailView.as_view(), name='purchase-cart-item-detail'),
    path('cart-sessions/<int:session_id>/items/', views.PurchaseCartItemListCreateView.as_view(), name='purchase-cart-session-items'),
]
