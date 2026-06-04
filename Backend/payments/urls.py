from django.urls import path
from . import views

urlpatterns = [
    path('subscription/initiate/', views.initiate_subscription_payment, name='initiate-subscription'),
    path('order/initiate/', views.initiate_order_payment, name='initiate-order'),
    path('verify/<str:reference>/', views.verify_payment_view, name='verify-payment'),
    path('webhook/monnify/', views.monnify_webhook, name='monnify-webhook'),
    path('webhook/opay/', views.opay_webhook, name='opay-webhook'),
    path('history/', views.payment_history, name='payment-history'),
    path('admin/list/', views.admin_payment_list, name='admin-payment-list'),
    path('admin/verify/<str:reference>/', views.admin_verify_manual_payment, name='admin-verify-manual'),
]
