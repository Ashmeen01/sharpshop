from django.contrib import admin
from .models import Vendor, VendorShop

@admin.action(description='Mark selected vendors as verified')
def make_verified(modeladmin, request, queryset):
    queryset.update(is_verified=True)

class VendorAdmin(admin.ModelAdmin):
    list_display = ('business_name', 'full_name', 'phone', 'email', 'state', 'is_verified', 'created_at')
    list_filter = ('is_verified', 'state')
    search_fields = ('business_name', 'full_name', 'phone', 'email')
    actions = [make_verified]

admin.site.register(Vendor, VendorAdmin)

@admin.register(VendorShop)
class VendorShopAdmin(admin.ModelAdmin):
    list_display = ('shop_name', 'vendor', 'slug', 'created_at')
    search_fields = ('shop_name', 'vendor__business_name')
