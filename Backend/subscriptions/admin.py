from django.contrib import admin
from .models import SubscriptionPlan, VendorSubscription

@admin.register(SubscriptionPlan)
class SubscriptionPlanAdmin(admin.ModelAdmin):
    list_display = ('name', 'price', 'is_premium')
    search_fields = ('name',)

@admin.register(VendorSubscription)
class VendorSubscriptionAdmin(admin.ModelAdmin):
    list_display = ('vendor', 'plan', 'payment_status', 'start_date', 'end_date', 'is_active')
    list_filter = ('payment_status', 'is_active', 'plan')
    search_fields = ('vendor__business_name', 'vendor__user__email')
