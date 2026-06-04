from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from accounts.models import User, ResetOTP


class UserAdmin(BaseUserAdmin):
    ordering = ['id']
    list_display = ['email', 'phone_number', 'full_name', 'is_vendor', 'is_staff', 'is_superuser']
    search_fields = ['email', 'phone_number', 'full_name']
    
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal Info', {'fields': ('full_name', 'phone_number', 'is_vendor')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'phone_number', 'password', 'full_name', 'is_vendor'),
        }),
    )

admin.site.register(User, UserAdmin)

@admin.register(ResetOTP)
class ResetOTPAdmin(admin.ModelAdmin):
    list_display = ('user', 'otp_code', 'created_at', 'expires_at', 'is_used', 'verification_attempts')
    list_filter = ('is_used', 'created_at')
    search_fields = ('user__email', 'otp_code')
