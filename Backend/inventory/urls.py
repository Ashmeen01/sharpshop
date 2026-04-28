from django.urls import path
from . import views

urlpatterns = [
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
]
