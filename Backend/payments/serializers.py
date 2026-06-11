from rest_framework import serializers
from .models import Payment, SubscriptionTransaction, Refund, WebhookLog, RefundAuditLog


# ─────────────────────────────────────────────────────────
# Payment Serializers
# ─────────────────────────────────────────────────────────

class PaymentSerializer(serializers.ModelSerializer):
    """Full read serializer — used in list, detail, history endpoints."""
    user_name = serializers.SerializerMethodField()
    order_display = serializers.SerializerMethodField()
    vendor_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            'id', 'user', 'user_name', 'vendor', 'vendor_name',
            'order', 'order_display', 'subscription',
            'payment_type', 'gateway', 'reference', 'gateway_reference',
            'amount', 'currency', 'status', 'payment_method',
            'gateway_response', 'paid_at', 'created_at', 'updated_at',
        ]
        read_only_fields = fields

    def get_user_name(self, obj):
        if obj.user:
            return obj.user.full_name or obj.user.email
        return None

    def get_order_display(self, obj):
        if obj.order:
            return f"ORD-{str(obj.order.id).zfill(5)}"
        return None

    def get_vendor_name(self, obj):
        if obj.vendor:
            return obj.vendor.business_name
        if obj.order and obj.order.vendor:
            return obj.order.vendor.business_name
        return None


class PaymentInitializeSerializer(serializers.Serializer):
    """
    Write serializer — validates the body for POST /api/payments/initialize/.
    """
    GATEWAY_CHOICES = ['OPAY', 'MONNIFY', 'MANUAL']
    PAYMENT_TYPE_CHOICES = ['ORDER_PAYMENT', 'SUBSCRIPTION_PAYMENT']

    payment_type = serializers.ChoiceField(choices=PAYMENT_TYPE_CHOICES)
    entity_id = serializers.IntegerField(
        help_text="order.id for ORDER_PAYMENT, plan.id for SUBSCRIPTION_PAYMENT"
    )
    gateway = serializers.ChoiceField(choices=GATEWAY_CHOICES)

    def validate_entity_id(self, value):
        if value <= 0:
            raise serializers.ValidationError("entity_id must be a positive integer.")
        return value


class PaymentVerifySerializer(serializers.Serializer):
    """
    Write serializer — validates body for POST /api/payments/verify/.
    """
    reference = serializers.CharField(max_length=100)

    def validate_reference(self, value):
        if not value.strip():
            raise serializers.ValidationError("Reference cannot be blank.")
        return value.strip()


class PaymentRetrySerializer(serializers.Serializer):
    """
    Write serializer — validates body for POST /api/payments/retry/.
    """
    GATEWAY_CHOICES = ['OPAY', 'MONNIFY', 'MANUAL']

    reference = serializers.CharField(max_length=100)
    gateway = serializers.ChoiceField(choices=GATEWAY_CHOICES)


# ─────────────────────────────────────────────────────────
# Refund Serializers
# ─────────────────────────────────────────────────────────

class RefundSerializer(serializers.ModelSerializer):
    """Full read serializer for refund list/detail."""
    payment_reference = serializers.ReadOnlyField(source='payment.reference')
    payment_amount = serializers.ReadOnlyField(source='payment.amount')
    payment_gateway = serializers.ReadOnlyField(source='payment.gateway')
    order_display = serializers.SerializerMethodField()
    requested_by_email = serializers.ReadOnlyField(source='requested_by.email')
    approved_by_email = serializers.SerializerMethodField()

    class Meta:
        model = Refund
        fields = [
            'id', 'payment', 'payment_reference', 'payment_amount', 'payment_gateway',
            'order_display', 'amount', 'reason', 'status',
            'requested_by', 'requested_by_email',
            'approved_by', 'approved_by_email',
            'created_at', 'updated_at',
        ]
        read_only_fields = fields

    def get_order_display(self, obj):
        if obj.payment and obj.payment.order:
            return f"ORD-{str(obj.payment.order.id).zfill(5)}"
        return None

    def get_approved_by_email(self, obj):
        if obj.approved_by:
            return obj.approved_by.email
        return None


class RefundRequestSerializer(serializers.Serializer):
    """
    Write serializer — validates body for POST /api/refunds/request/.
    """
    payment_reference = serializers.CharField(max_length=100)
    amount = serializers.DecimalField(max_digits=12, decimal_places=2)
    reason = serializers.CharField(min_length=10, max_length=1000)

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Refund amount must be greater than zero.")
        return value

    def validate_reason(self, value):
        if not value.strip():
            raise serializers.ValidationError("Reason cannot be blank.")
        return value.strip()


class RefundActionSerializer(serializers.Serializer):
    """
    Write serializer — validates body for refund approve/reject (staff only).
    """
    confirmation = serializers.CharField(
        help_text="Must be the string 'CONFIRM' to prevent accidental approvals."
    )
    admin_note = serializers.CharField(required=False, allow_blank=True, max_length=500)

    def validate_confirmation(self, value):
        if value.strip().upper() != 'CONFIRM':
            raise serializers.ValidationError(
                "You must type 'CONFIRM' to proceed with this action."
            )
        return value


# ─────────────────────────────────────────────────────────
# Webhook & Audit Serializers
# ─────────────────────────────────────────────────────────

class WebhookLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WebhookLog
        fields = ['id', 'gateway', 'event_type', 'payload', 'processed', 'created_at']
        read_only_fields = fields


class RefundAuditLogSerializer(serializers.ModelSerializer):
    admin_email = serializers.ReadOnlyField(source='admin.email')

    class Meta:
        model = RefundAuditLog
        fields = [
            'id', 'admin', 'admin_email', 'admin_name',
            'order_id', 'amount', 'reason',
            'ip_address', 'gateway_response', 'timestamp',
        ]
        read_only_fields = fields


class SubscriptionTransactionSerializer(serializers.ModelSerializer):
    vendor_name = serializers.ReadOnlyField(source='vendor.business_name')

    class Meta:
        model = SubscriptionTransaction
        fields = [
            'id', 'vendor', 'vendor_name', 'plan_name',
            'amount', 'duration_days', 'starts_at', 'expires_at', 'payment',
        ]
        read_only_fields = fields
