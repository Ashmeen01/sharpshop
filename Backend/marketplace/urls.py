from django.urls import path
from . import views

urlpatterns = [
    # Public
    path('products/', views.public_product_list, name='public_product_list'),
    path('categories/', views.category_list, name='category_list'),

    # Auth required (vendor sees own, admin sees all)
    path('manage/products/', views.product_list, name='product_list'),
    path('manage/products/<int:product_id>/', views.product_detail, name='product_detail'),
    path('manage/products/<int:product_id>/adjust-stock/', views.adjust_stock, name='adjust_stock'),
]
