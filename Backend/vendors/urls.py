from django.urls import path
from . import views

urlpatterns = [
    path('states/', views.get_states, name='get_states'),
    path('lgas/', views.get_lgas, name='get_lgas'),
    path('dashboard/', views.vendor_dashboard, name='vendor_dashboard'),
    path('dashboard/stats/', views.dashboard_stats, name='dashboard_stats'),
    path('claim-trial/', views.claim_free_trial, name='claim_free_trial'),
    path('shop/create/', views.setup_shop, name='setup_shop'),
    path('shops/public/', views.list_public_shops, name='list_public_shops'),
    path('shop/public/<slug:slug>/', views.get_shop_details, name='get_shop_details'),
]
