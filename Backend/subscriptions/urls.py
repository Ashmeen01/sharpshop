from django.urls import path
from . import views

urlpatterns = [
    path('settings/', views.get_platform_settings, name='get_platform_settings'),
    path('subscribe/', views.subscribe_to_plan, name='subscribe_to_plan'),
    path('admin/list/', views.admin_list_subscriptions, name='admin_list_subscriptions'),
]
