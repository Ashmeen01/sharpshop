from django.urls import path
from . import views

urlpatterns = [
    path('create/', views.create_order, name='create_order'),
    path('vendor/', views.vendor_orders, name='vendor_orders'),
    path('my-orders/', views.customer_orders, name='customer_orders'),
]
