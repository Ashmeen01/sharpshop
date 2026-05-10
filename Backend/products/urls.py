from django.urls import path
from . import views

urlpatterns = [
    path('create/', views.create_product, name='create_product'),
    path('<int:product_id>/update/', views.update_product, name='update_product'),
    path('vendor/', views.vendor_product_list, name='vendor_product_list'),
    path('all/', views.vendor_product_list, name='all_products'),
    path('master/', views.master_product_list, name='master_product_list'),
    path('upload-whatsapp/', views.upload_whatsapp, name='upload_whatsapp'),
    path('categories/', views.category_list, name='category_list'),
    path('categories/create/', views.create_category, name='create_category'),
    path('reviews/create/', views.create_review, name='create_review'),
    path('reviews/my-reviews/', views.list_my_reviewed_products, name='list_my_reviewed_products'),
    path('in-stock/', views.in_stock_products, name='in_stock_products'),
]
