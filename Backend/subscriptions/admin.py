from django.contrib import admin
from .models import PlatformSettings, VendorSubscription

@admin.register(PlatformSettings)
class PlatformSettingsAdmin(admin.ModelAdmin):
    list_display = ('__str__', 'first_payment_amount', 'renewal_amount', 'trial_duration_days')

@admin.register(VendorSubscription)
class VendorSubscriptionAdmin(admin.ModelAdmin):
    list_display = ('vendor', 'payment_status', 'start_date', 'end_date', 'is_active')
    list_filter = ('payment_status', 'is_active')
    search_fields = ('vendor__business_name', 'vendor__user__email')
