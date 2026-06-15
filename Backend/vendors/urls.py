from django.urls import path
from . import views

urlpatterns = [
    path('states/', views.get_states, name='get_states'),
    path('lgas/', views.get_lgas, name='get_lgas'),
    path('dashboard/', views.vendor_dashboard, name='vendor_dashboard'),
    path('dashboard/stats/', views.dashboard_stats, name='dashboard_stats'),
    path('dashboard/analytics/', views.vendor_analytics, name='vendor_analytics'),
    path('dashboard/history/', views.historical_analytics, name='historical_analytics'),
    path('claim-trial/', views.claim_free_trial, name='claim_free_trial'),
    path('shop/create/', views.setup_shop, name='setup_shop'),
    path('shops/public/', views.list_public_shops, name='list_public_shops'),
    path('shop/public/<slug:slug>/', views.get_shop_details, name='get_shop_details'),

    # Admin Vendor Management
    path('admin/vendors/', views.admin_vendor_list, name='admin_vendor_list'),
    path('admin/vendors/<int:vendor_id>/', views.admin_vendor_detail, name='admin_vendor_detail'),

    # Admin Shop Management
    path('admin/shops/', views.admin_shop_list, name='admin_shop_list'),
    path('admin/shops/<int:shop_id>/', views.admin_shop_detail, name='admin_shop_detail'),

    # Featured
    path('featured/', views.featured_vendors, name='featured_vendors'),
]
