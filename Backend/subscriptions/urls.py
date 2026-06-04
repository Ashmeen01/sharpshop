from django.urls import path
from . import views

urlpatterns = [
    path('plans/', views.get_plans, name='get_subscription_plans'),
    path('subscribe/', views.subscribe_to_plan, name='subscribe_to_plan'),
    path('admin/list/', views.admin_list_subscriptions, name='admin_list_subscriptions'),
]
