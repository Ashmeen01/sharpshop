from django.urls import path
from . import views
from . import stats_views

urlpatterns = [
    # Public
    path('products/', views.public_product_list, name='public_product_list'),
    path('products/public/', views.public_product_list, name='public_product_list_alt'),
    path('products/public/<str:product_id>/', views.public_product_detail, name='public_product_detail'),
    path('products/public/<str:product_id>/review/', views.submit_review, name='submit_review'),
    path('categories/', views.category_list, name='category_list'),
    path('promotions/analytics/log/', views.log_promotion_event, name='log_promotion_event'),
    path('stats/', stats_views.marketplace_stats, name='marketplace_stats'),
    path('recent-order/', stats_views.marketplace_recent_order, name='marketplace_recent_order'),


    # Auth required (vendor sees own, admin sees all)
    path('manage/products/', views.product_list, name='product_list'),
    path('manage/products/<int:product_id>/', views.product_detail, name='product_detail'),
    path('manage/products/<int:product_id>/adjust-stock/', views.adjust_stock, name='adjust_stock'),
]
