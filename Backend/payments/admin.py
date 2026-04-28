from django.contrib import admin
from .models import Payment, SubscriptionTransaction

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['reference', 'user', 'payment_type', 'provider', 'amount', 'status', 'created_at']
    list_filter = ['status', 'payment_type', 'provider']
    search_fields = ['reference', 'user__username', 'user__email']
    actions = ['mark_as_paid']

    def mark_as_paid(self, request, queryset):
        from .views import activate_payment_result
        count = 0
        for payment in queryset:
            if payment.status != 'paid':
                payment.status = 'paid'
                payment.save()
                activate_payment_result(payment)
                count += 1
        self.message_user(request, f"{count} payments marked as paid and services activated.")
    mark_as_paid.short_description = "Mark as Paid (Activates Service)"

@admin.register(SubscriptionTransaction)
class SubscriptionTransactionAdmin(admin.ModelAdmin):
    list_display = ['vendor', 'plan_name', 'amount', 'starts_at', 'expires_at']
    search_fields = ['vendor__business_name', 'plan_name']
