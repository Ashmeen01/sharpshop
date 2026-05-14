from django.urls import path
from . import views

urlpatterns = [
    # Customers
    path('list/', views.CustomerListCreateView.as_view(), name='customer-list'),
    path('list/<int:pk>/', views.CustomerDetailView.as_view(), name='customer-detail'),
    path('list/<int:customer_id>/statement/', views.generate_customer_statement_pdf, name='customer-statement'),
    path('ledger/<int:customer_id>/', views.CustomerLedgerView.as_view(), name='customer-ledger'),

    # Sales
    path('sales/', views.SaleListCreateView.as_view(), name='sale-list'),
    path('sales/<int:pk>/', views.SaleDetailView.as_view(), name='sale-detail'),
    path('sales/<int:sale_id>/items/', views.SaleItemListCreateView.as_view(), name='sale-item-list'),
    path('sales/<int:sale_id>/void/', views.void_sale, name='void-sale'),
    path('sales/<int:sale_id>/receipt/', views.generate_invoice_receipt, name='sale-receipt'),
    path('sales/<int:sale_id>/pdf/', views.generate_billing_order_pdf, name='sale-pdf'),

    # Payments
    path('payments/', views.PaymentListCreateView.as_view(), name='payment-list'),
    path('payments/<int:pk>/', views.PaymentDetailView.as_view(), name='payment-detail'),
    path('payments/<int:payment_id>/receipt/', views.generate_payment_receipt, name='payment-receipt'),
    path('account-types/', views.PaymentAccountListCreateView.as_view(), name='account-list'),
    path('account-types/<int:pk>/', views.PaymentAccountDetailView.as_view(), name='account-detail'),
    path('payment-methods/', views.PaymentMethodListView.as_view(), name='payment-method-list'),

    # Truck Loads
    path('truck-loads/', views.TruckLoadListCreateView.as_view(), name='truck-load-list'),
    path('truck-loads/<int:pk>/', views.TruckLoadDetailView.as_view(), name='truck-load-detail'),

    # Cart
    path('cart/', views.CartSessionListCreateView.as_view(), name='cart-list'),
    path('cart/<int:pk>/', views.CartSessionDetailView.as_view(), name='cart-detail'),
    path('cart/<int:session_id>/items/', views.CartItemListCreateView.as_view(), name='cart-item-list'),
    path('cart-items/<int:pk>/', views.CartItemDetailView.as_view(), name='cart-item-detail'),
]
