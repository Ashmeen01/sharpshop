from django.contrib import admin
from django.utils.html import format_html
from django.urls import reverse

from .models import Payment, SubscriptionTransaction, WebhookLog, Refund, RefundAuditLog
from .core import PaymentCore


# ─────────────────────────────────────────────────────────────────────────────
# Payment Admin
# ─────────────────────────────────────────────────────────────────────────────

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = [
        'reference', 'user_email', 'payment_type', 'gateway',
        'amount_display', 'status_badge', 'created_at',
    ]
    list_filter = ['status', 'gateway', 'payment_type', 'currency', 'created_at']
    search_fields = [
        'reference', 'gateway_reference',
        'user__email', 'user__full_name',
    ]
    readonly_fields = [
        'reference', 'gateway_reference', 'gateway_response',
        'paid_at', 'created_at', 'updated_at',
    ]
    ordering = ['-created_at']
    date_hierarchy = 'created_at'
    list_per_page = 50

    fieldsets = (
        ('Core', {
            'fields': (
                'user', 'payment_type', 'gateway', 'reference',
                'gateway_reference', 'status', 'payment_method',
            )
        }),
        ('Amounts', {
            'fields': ('amount', 'currency'),
        }),
        ('Linked Records', {
            'fields': ('order', 'subscription', 'vendor'),
        }),
        ('Timestamps', {
            'fields': ('paid_at', 'created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
        ('Gateway Raw Response', {
            'fields': ('gateway_response',),
            'classes': ('collapse',),
        }),
    )

    actions = ['mark_as_paid', 'mark_as_failed', 'mark_as_cancelled']

    def user_email(self, obj):
        return obj.user.email if obj.user else '—'
    user_email.short_description = 'Customer'
    user_email.admin_order_field = 'user__email'

    def amount_display(self, obj):
        return f"₦{float(obj.amount):,.2f}"
    amount_display.short_description = 'Amount'
    amount_display.admin_order_field = 'amount'

    def status_badge(self, obj):
        colours = {
            'SUCCESS': '#10b981',
            'paid':    '#10b981',
            'PENDING': '#f59e0b',
            'PROCESSING': '#3b82f6',
            'FAILED':   '#ef4444',
            'CANCELLED': '#6b7280',
            'REFUNDED': '#8b5cf6',
        }
        colour = colours.get(obj.status, '#6b7280')
        return format_html(
            '<span style="background:{};color:white;padding:3px 10px;'
            'border-radius:12px;font-size:11px;font-weight:bold;">{}</span>',
            colour, obj.status
        )
    status_badge.short_description = 'Status'

    @admin.action(description='✅ Mark selected as Paid (activates service)')
    def mark_as_paid(self, request, queryset):
        count = 0
        for payment in queryset.exclude(status__in=('SUCCESS', 'paid')):
            payment.status = 'SUCCESS'
            payment.save(update_fields=['status', 'updated_at'])
            try:
                PaymentCore.activate(payment)
            except Exception:
                pass
            count += 1
        self.message_user(request, f"{count} payment(s) marked as paid and services activated.")

    @admin.action(description='❌ Mark selected as Failed')
    def mark_as_failed(self, request, queryset):
        updated = queryset.exclude(status='SUCCESS').update(status='FAILED')
        self.message_user(request, f"{updated} payment(s) marked as failed.")

    @admin.action(description='🚫 Mark selected as Cancelled')
    def mark_as_cancelled(self, request, queryset):
        updated = queryset.exclude(status='SUCCESS').update(status='CANCELLED')
        self.message_user(request, f"{updated} payment(s) marked as cancelled.")


# ─────────────────────────────────────────────────────────────────────────────
# WebhookLog Admin
# ─────────────────────────────────────────────────────────────────────────────

@admin.register(WebhookLog)
class WebhookLogAdmin(admin.ModelAdmin):
    list_display = ['id', 'gateway', 'event_type', 'processed_badge', 'created_at']
    list_filter = ['gateway', 'processed', 'created_at']
    search_fields = ['event_type', 'gateway']
    readonly_fields = ['gateway', 'event_type', 'payload', 'processed', 'created_at']
    ordering = ['-created_at']
    list_per_page = 100

    def processed_badge(self, obj):
        if obj.processed:
            return format_html(
                '<span style="background:#10b981;color:white;padding:2px 8px;'
                'border-radius:10px;font-size:11px;">Processed</span>'
            )
        return format_html(
            '<span style="background:#f59e0b;color:white;padding:2px 8px;'
            'border-radius:10px;font-size:11px;">Pending</span>'
        )
    processed_badge.short_description = 'Processed'


# ─────────────────────────────────────────────────────────────────────────────
# Refund Admin
# ─────────────────────────────────────────────────────────────────────────────

@admin.register(Refund)
class RefundAdmin(admin.ModelAdmin):
    list_display = [
        'id', 'payment_reference', 'requester_email',
        'amount_display', 'status_badge', 'created_at',
    ]
    list_filter = ['status', 'created_at']
    search_fields = [
        'payment__reference', 'requested_by__email',
        'reason',
    ]
    readonly_fields = ['created_at', 'updated_at', 'approved_by']
    ordering = ['-created_at']

    fieldsets = (
        ('Refund Details', {
            'fields': ('payment', 'amount', 'reason', 'status'),
        }),
        ('Parties', {
            'fields': ('requested_by', 'approved_by'),
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )

    actions = ['approve_refunds', 'reject_refunds']

    def payment_reference(self, obj):
        return obj.payment.reference if obj.payment else '—'
    payment_reference.short_description = 'Payment Ref'

    def requester_email(self, obj):
        return obj.requested_by.email if obj.requested_by else '—'
    requester_email.short_description = 'Requested By'

    def amount_display(self, obj):
        return f"₦{float(obj.amount):,.2f}"
    amount_display.short_description = 'Amount'

    def status_badge(self, obj):
        colours = {
            'PENDING':    '#f59e0b',
            'APPROVED':   '#3b82f6',
            'PROCESSING': '#6366f1',
            'REFUNDED':   '#10b981',
            'FAILED':     '#ef4444',
            'REJECTED':   '#6b7280',
        }
        colour = colours.get(obj.status, '#6b7280')
        return format_html(
            '<span style="background:{};color:white;padding:3px 10px;'
            'border-radius:12px;font-size:11px;font-weight:bold;">{}</span>',
            colour, obj.status
        )
    status_badge.short_description = 'Status'

    @admin.action(description='✅ Approve & process selected refunds via gateway')
    def approve_refunds(self, request, queryset):
        from services.payments.payment_service import PaymentService
        count = 0
        for refund in queryset.filter(status='PENDING'):
            refund.status = 'PROCESSING'
            refund.approved_by = request.user
            refund.save(update_fields=['status', 'approved_by', 'updated_at'])
            try:
                result = PaymentService.refund_payment(
                    gateway_name=refund.payment.gateway,
                    reference=refund.payment.reference,
                    amount=refund.amount,
                    reason=refund.reason,
                )
                refund.status = 'REFUNDED' if result.get('success') else 'FAILED'
                if result.get('success'):
                    refund.payment.status = 'REFUNDED'
                    refund.payment.save(update_fields=['status', 'updated_at'])
            except Exception as e:
                refund.status = 'FAILED'
            refund.save(update_fields=['status', 'updated_at'])
            count += 1
        self.message_user(request, f"{count} refund(s) processed.")

    @admin.action(description='❌ Reject selected refunds')
    def reject_refunds(self, request, queryset):
        updated = queryset.filter(status='PENDING').update(
            status='REJECTED', approved_by=request.user
        )
        self.message_user(request, f"{updated} refund(s) rejected.")


# ─────────────────────────────────────────────────────────────────────────────
# RefundAuditLog Admin
# ─────────────────────────────────────────────────────────────────────────────

@admin.register(RefundAuditLog)
class RefundAuditLogAdmin(admin.ModelAdmin):
    list_display = ['id', 'admin_name', 'order_id', 'amount_display', 'ip_address', 'timestamp']
    list_filter = ['timestamp']
    search_fields = ['admin_name', 'order_id', 'reason']
    readonly_fields = [f.name for f in RefundAuditLog._meta.get_fields() if hasattr(f, 'name')]
    ordering = ['-timestamp']

    def amount_display(self, obj):
        return f"₦{float(obj.amount):,.2f}"
    amount_display.short_description = 'Amount'

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


# ─────────────────────────────────────────────────────────────────────────────
# SubscriptionTransaction Admin
# ─────────────────────────────────────────────────────────────────────────────

@admin.register(SubscriptionTransaction)
class SubscriptionTransactionAdmin(admin.ModelAdmin):
    list_display = ['vendor', 'plan_name', 'amount_display', 'starts_at', 'expires_at']
    list_filter = ['plan_name', 'starts_at']
    search_fields = ['vendor__business_name', 'plan_name']
    ordering = ['-starts_at']

    def amount_display(self, obj):
        return f"₦{float(obj.amount):,.2f}"
    amount_display.short_description = 'Amount'
