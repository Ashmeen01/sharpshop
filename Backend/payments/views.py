import logging
from django.utils import timezone
from django.conf import settings
from django.db.models import Q, Sum, Count
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework import status
from rest_framework.throttling import ScopedRateThrottle

from .models import Payment, Refund, WebhookLog, RefundAuditLog
from .serializers import (
    PaymentSerializer,
    PaymentInitializeSerializer,
    PaymentVerifySerializer,
    PaymentRetrySerializer,
    RefundSerializer,
    RefundRequestSerializer,
    RefundActionSerializer,
    WebhookLogSerializer,
    RefundAuditLogSerializer,
)
from .core import PaymentCore

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _get_client_ip(request):
    x_forwarded = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded:
        return x_forwarded.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')


def _is_staff(user):
    return user.is_staff or user.is_superuser


# ─────────────────────────────────────────────────────────────────────────────
# PAYMENT INITIALIZATION
# POST /api/payments/initialize/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@throttle_classes([ScopedRateThrottle])
def initialize_payment(request):
    """
    Initializes a new payment transaction.

    Request body:
        payment_type  — 'ORDER_PAYMENT' or 'SUBSCRIPTION_PAYMENT'
        entity_id     — order.id or plan.id
        gateway       — 'MONNIFY', 'OPAY', or 'MANUAL'

    Response:
        reference, checkout_url, status, is_manual (+ account details for MANUAL)
    """
    request.throttle_scope = 'payment'
    serializer = PaymentInitializeSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data

    try:
        result = PaymentCore.initialize(
            payment_type=data['payment_type'],
            entity_id=data['entity_id'],
            gateway=data['gateway'],
            user=request.user,
            request=request,
        )
    except ValueError as exc:
        return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as exc:
        logger.error(f"[initialize_payment] Unexpected error: {exc}")
        return Response(
            {'error': 'Payment initialization failed. Please try again.'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    payment_data = PaymentSerializer(result['payment']).data

    if result.get('is_manual'):
        return Response({
            'status': 'success',
            'reference': result['reference'],
            'is_manual': True,
            'account_details': result.get('account_details'),
            'amount': result.get('amount'),
            'message': 'Manual transfer initiated. Please pay to the account below.',
            'payment': payment_data,
        }, status=status.HTTP_201_CREATED)

    return Response({
        'status': 'success',
        'reference': result['reference'],
        'payment_url': result['checkout_url'],
        'is_manual': False,
        'payment': payment_data,
    }, status=status.HTTP_201_CREATED)


# ─────────────────────────────────────────────────────────────────────────────
# PAYMENT VERIFICATION
# POST /api/payments/verify/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@throttle_classes([ScopedRateThrottle])
def verify_payment(request):
    """
    Verifies a payment by reference with its gateway.
    Never trust frontend success messages — always verify from backend.

    Request body:
        reference — payment reference string

    Response:
        verified (bool), payment object, message
    """
    request.throttle_scope = 'payment'
    serializer = PaymentVerifySerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

    reference = serializer.validated_data['reference']

    try:
        result = PaymentCore.verify(reference)
    except ValueError as exc:
        return Response({'error': str(exc)}, status=status.HTTP_404_NOT_FOUND)
    except Exception as exc:
        logger.error(f"[verify_payment] Error: {exc}")
        return Response(
            {'error': 'Verification failed. Please try again.'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    payment_data = PaymentSerializer(result['payment']).data
    
    # For manual payments awaiting verification, don't return 402, return 200 with pending status
    is_pending_manual = not result['verified'] and payment_data.get('gateway') == 'MANUAL' and payment_data.get('status') == 'PENDING'
    http_status = status.HTTP_200_OK if (result['verified'] or is_pending_manual) else status.HTTP_402_PAYMENT_REQUIRED

    return Response({
        'verified': result['verified'],
        'status': 'pending' if is_pending_manual else ('paid' if result['verified'] else 'failed'),
        'message': result['message'],
        'payment': payment_data,
    }, status=http_status)


# ─────────────────────────────────────────────────────────────────────────────
# PAYMENT RETRY
# POST /api/payments/retry/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@throttle_classes([ScopedRateThrottle])
def retry_payment(request):
    """
    Retries a failed or cancelled payment with the same or different gateway.
    Cancels the old payment record and creates a fresh one.

    Request body:
        reference — original payment reference
        gateway   — 'MONNIFY', 'OPAY', or 'MANUAL'
    """
    request.throttle_scope = 'payment'
    serializer = PaymentRetrySerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data

    try:
        result = PaymentCore.retry(
            reference=data['reference'],
            new_gateway=data['gateway'],
            user=request.user,
        )
    except ValueError as exc:
        return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as exc:
        logger.error(f"[retry_payment] Error: {exc}")
        return Response(
            {'error': 'Retry failed. Please try again.'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    payment_data = PaymentSerializer(result['payment']).data

    if result.get('is_manual'):
        return Response({
            'status': 'success',
            'reference': result['reference'],
            'is_manual': True,
            'account_details': result.get('account_details'),
            'amount': result.get('amount'),
            'payment': payment_data,
        }, status=status.HTTP_201_CREATED)

    return Response({
        'status': 'success',
        'reference': result['reference'],
        'payment_url': result['checkout_url'],
        'is_manual': False,
        'payment': payment_data,
    }, status=status.HTTP_201_CREATED)


# ─────────────────────────────────────────────────────────────────────────────
# PAYMENT LIST
# GET /api/payments/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payment_list(request):
    """
    Returns paginated payment list.
    - Staff/admin: all payments with optional filters.
    - Regular users: only their own payments.

    Query params: status, gateway, payment_type, from_date, to_date, user_id (staff only)
    """
    qs = Payment.objects.select_related('user', 'order', 'subscription', 'vendor').order_by('-created_at')

    if not _is_staff(request.user):
        qs = qs.filter(user=request.user)

    # Filters
    filter_status = request.query_params.get('status')
    filter_gateway = request.query_params.get('gateway')
    filter_type = request.query_params.get('payment_type')
    filter_from = request.query_params.get('from_date')
    filter_to = request.query_params.get('to_date')
    filter_user = request.query_params.get('user_id')

    if filter_status:
        qs = qs.filter(status=filter_status.upper())
    if filter_gateway:
        qs = qs.filter(gateway=filter_gateway.upper())
    if filter_type:
        qs = qs.filter(payment_type=filter_type.upper())
    if filter_from:
        qs = qs.filter(created_at__date__gte=filter_from)
    if filter_to:
        qs = qs.filter(created_at__date__lte=filter_to)
    if filter_user and _is_staff(request.user):
        qs = qs.filter(user__id=filter_user)

    serializer = PaymentSerializer(qs, many=True)
    return Response({'count': qs.count(), 'results': serializer.data})


# ─────────────────────────────────────────────────────────────────────────────
# PAYMENT DETAIL
# GET /api/payments/{id}/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payment_detail(request, payment_id):
    """Returns a single payment by ID. Users can only access their own."""
    try:
        payment = Payment.objects.select_related('user', 'order', 'subscription', 'vendor').get(id=payment_id)
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)

    if not _is_staff(request.user) and payment.user != request.user:
        return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    return Response(PaymentSerializer(payment).data)


# ─────────────────────────────────────────────────────────────────────────────
# PAYMENT HISTORY (Alias)
# GET /api/payments/history/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payment_history(request):
    """Returns the authenticated user's payment history."""
    payments = Payment.objects.filter(
        user=request.user
    ).select_related('order', 'subscription', 'vendor').order_by('-created_at')
    serializer = PaymentSerializer(payments, many=True)
    return Response({'count': payments.count(), 'results': serializer.data})


# ─────────────────────────────────────────────────────────────────────────────
# PAYMENT RECEIPT (PDF)
# GET /api/payments/{id}/receipt/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payment_receipt(request, payment_id):
    """Generates and returns a branded PDF receipt for a successful payment."""
    try:
        payment = Payment.objects.select_related(
            'user', 'order', 'subscription', 'vendor'
        ).get(id=payment_id)
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)

    if not _is_staff(request.user) and payment.user != request.user:
        return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    if payment.status not in ('SUCCESS', 'paid'):
        return Response(
            {'error': 'Receipt is only available for successful payments.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        from .receipt import generate_pdf_receipt
        return generate_pdf_receipt(payment)
    except ImportError as exc:
        return Response({'error': str(exc)}, status=status.HTTP_501_NOT_IMPLEMENTED)
    except Exception as exc:
        logger.error(f"[payment_receipt] PDF generation failed: {exc}")
        return Response(
            {'error': 'Receipt generation failed.'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ─────────────────────────────────────────────────────────────────────────────
# WEBHOOK ENDPOINTS
# POST /api/payments/webhooks/{gateway}/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def webhook_monnify(request):
    """Receives and processes Monnify payment webhooks."""
    signature = request.headers.get('monnify-signature', '')
    result = PaymentCore.process_webhook('MONNIFY', request.data, signature)
    if result['accepted']:
        return Response({'status': 'received'}, status=status.HTTP_200_OK)
    return Response({'error': result['message']}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def webhook_opay(request):
    """Receives and processes OPay payment webhooks."""
    signature = (
        request.headers.get('opay-signature')
        or request.headers.get('Signature')
        or request.headers.get('HMAC-SHA512')
        or ''
    )
    result = PaymentCore.process_webhook('OPAY', request.data, signature)
    if result['accepted']:
        # OPay expects a specific success response body
        return Response({'code': '00000', 'message': 'SUCCESS'}, status=status.HTTP_200_OK)
    return Response({'code': '00001', 'message': result['message']}, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────────────────────
# REFUND — REQUEST
# POST /api/refunds/request/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def refund_request(request):
    """
    Allows an authenticated customer to request a refund for a successful payment.

    Request body:
        payment_reference — payment reference string
        amount            — refund amount (must not exceed payment amount)
        reason            — reason for refund (min 10 chars)
    """
    serializer = RefundRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    reference = data['payment_reference']

    try:
        payment = Payment.objects.get(reference=reference)
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)

    # Security: only the payment owner can request a refund
    if payment.user != request.user:
        return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    if payment.status not in ('SUCCESS', 'paid'):
        return Response(
            {'error': 'Refunds can only be requested for successful payments.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Prevent duplicate pending refund requests
    existing = Refund.objects.filter(payment=payment, status__in=('PENDING', 'APPROVED', 'PROCESSING')).first()
    if existing:
        return Response(
            {'error': 'A refund request is already pending for this payment.'},
            status=status.HTTP_409_CONFLICT
        )

    if data['amount'] > payment.amount:
        return Response(
            {'error': f'Refund amount cannot exceed the original payment amount of ₦{payment.amount}.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    refund = Refund.objects.create(
        payment=payment,
        amount=data['amount'],
        reason=data['reason'],
        status='PENDING',
        requested_by=request.user,
    )

    return Response(
        RefundSerializer(refund).data,
        status=status.HTTP_201_CREATED
    )


# ─────────────────────────────────────────────────────────────────────────────
# REFUND — APPROVE
# POST /api/refunds/{id}/approve/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def refund_approve(request, refund_id):
    """
    Staff-only: Approves a refund, triggers gateway refund call, and marks as REFUNDED.

    Request body:
        confirmation — must be the string 'CONFIRM'
        admin_note   — optional note
    """
    if not _is_staff(request.user):
        return Response({'error': 'Staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    serializer = RefundActionSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

    try:
        refund = Refund.objects.select_related('payment', 'payment__user').get(id=refund_id)
    except Refund.DoesNotExist:
        return Response({'error': 'Refund not found.'}, status=status.HTTP_404_NOT_FOUND)

    if refund.status not in ('PENDING',):
        return Response(
            {'error': f'Cannot approve a refund with status: {refund.status}'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Prevent duplicate approval
    if refund.status == 'REFUNDED':
        return Response({'error': 'Refund already completed.'}, status=status.HTTP_409_CONFLICT)

    payment = refund.payment

    # Mark as processing
    refund.status = 'PROCESSING'
    refund.approved_by = request.user
    refund.save(update_fields=['status', 'approved_by', 'updated_at'])

    # Execute gateway refund
    gateway_result = {'success': False, 'refund_reference': None, 'raw_response': {}}
    try:
        from services.payments.payment_service import PaymentService
        gateway_result = PaymentService.refund_payment(
            gateway_name=payment.gateway,
            reference=payment.reference,
            amount=refund.amount,
            reason=refund.reason,
        )
    except Exception as exc:
        logger.error(f"[refund_approve] Gateway refund failed for refund {refund_id}: {exc}")

    if gateway_result.get('success'):
        refund.status = 'REFUNDED'
        payment.status = 'REFUNDED'
        payment.save(update_fields=['status', 'updated_at'])

        # Notify customer
        try:
            from services.notification_service import NotificationService
            NotificationService.send_refund_completed(payment.user, refund)
        except Exception as e:
            logger.error(f"[refund_approve] Notification failed: {e}")

        # Audit trail
        order_id = f"ORD-{str(payment.order.id).zfill(5)}" if payment.order else 'N/A'
        RefundAuditLog.objects.create(
            admin=request.user,
            admin_name=request.user.full_name or request.user.email,
            order_id=order_id,
            amount=refund.amount,
            ip_address=_get_client_ip(request),
            reason=refund.reason,
            gateway_response=gateway_result.get('raw_response'),
        )
    else:
        refund.status = 'FAILED'

    refund.save(update_fields=['status', 'updated_at'])

    return Response(RefundSerializer(refund).data)


# ─────────────────────────────────────────────────────────────────────────────
# REFUND — REJECT
# POST /api/refunds/{id}/reject/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def refund_reject(request, refund_id):
    """Staff-only: Rejects a pending refund request."""
    if not _is_staff(request.user):
        return Response({'error': 'Staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    serializer = RefundActionSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

    try:
        refund = Refund.objects.get(id=refund_id)
    except Refund.DoesNotExist:
        return Response({'error': 'Refund not found.'}, status=status.HTTP_404_NOT_FOUND)

    if refund.status != 'PENDING':
        return Response(
            {'error': f'Cannot reject a refund with status: {refund.status}'},
            status=status.HTTP_400_BAD_REQUEST
        )

    refund.status = 'REJECTED'
    refund.approved_by = request.user
    refund.save(update_fields=['status', 'approved_by', 'updated_at'])

    return Response(RefundSerializer(refund).data)


# ─────────────────────────────────────────────────────────────────────────────
# REFUND LIST
# GET /api/refunds/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def refund_list(request):
    """
    Staff: all refunds with optional filters.
    Customer: their own refund requests.
    Query params: status
    """
    qs = Refund.objects.select_related(
        'payment', 'payment__user', 'payment__order', 'requested_by', 'approved_by'
    ).order_by('-created_at')

    if not _is_staff(request.user):
        qs = qs.filter(requested_by=request.user)

    filter_status = request.query_params.get('status')
    if filter_status:
        qs = qs.filter(status=filter_status.upper())

    serializer = RefundSerializer(qs, many=True)
    return Response({'count': qs.count(), 'results': serializer.data})


# ─────────────────────────────────────────────────────────────────────────────
# REFUND DETAIL
# GET /api/refunds/{id}/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def refund_detail(request, refund_id):
    """Returns a single refund by ID."""
    try:
        refund = Refund.objects.select_related(
            'payment', 'payment__user', 'requested_by', 'approved_by'
        ).get(id=refund_id)
    except Refund.DoesNotExist:
        return Response({'error': 'Refund not found.'}, status=status.HTTP_404_NOT_FOUND)

    if not _is_staff(request.user) and refund.requested_by != request.user:
        return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    return Response(RefundSerializer(refund).data)


# ─────────────────────────────────────────────────────────────────────────────
# ADMIN — DASHBOARD STATS
# GET /api/payments/admin/dashboard/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_dashboard(request):
    """
    Staff-only: Returns payment revenue analytics and gateway breakdown.

    Query params: from_date, to_date
    """
    if not _is_staff(request.user):
        return Response({'error': 'Staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    qs = Payment.objects.all()
    from_date = request.query_params.get('from_date')
    to_date = request.query_params.get('to_date')

    if from_date:
        qs = qs.filter(created_at__date__gte=from_date)
    if to_date:
        qs = qs.filter(created_at__date__lte=to_date)

    total_payments = qs.count()
    successful = qs.filter(status__in=('SUCCESS', 'paid'))
    failed = qs.filter(status='FAILED')
    pending = qs.filter(status__in=('PENDING', 'PROCESSING'))
    refunded = qs.filter(status='REFUNDED')

    total_revenue = successful.aggregate(t=Sum('amount'))['t'] or 0
    order_revenue = successful.filter(
        payment_type__in=('ORDER_PAYMENT', 'order')
    ).aggregate(t=Sum('amount'))['t'] or 0
    sub_revenue = successful.filter(
        payment_type__in=('SUBSCRIPTION_PAYMENT', 'subscription')
    ).aggregate(t=Sum('amount'))['t'] or 0

    gateway_stats = (
        qs.values('gateway')
        .annotate(count=Count('id'), revenue=Sum('amount'))
        .order_by('-revenue')
    )

    pending_refunds = Refund.objects.filter(status='PENDING').count()

    return Response({
        'summary': {
            'total_payments': total_payments,
            'successful_payments': successful.count(),
            'failed_payments': failed.count(),
            'pending_payments': pending.count(),
            'refunded_payments': refunded.count(),
            'pending_refund_requests': pending_refunds,
        },
        'revenue': {
            'total': float(total_revenue),
            'order_revenue': float(order_revenue),
            'subscription_revenue': float(sub_revenue),
        },
        'gateway_breakdown': list(gateway_stats),
    })


# ─────────────────────────────────────────────────────────────────────────────
# ADMIN — VERIFY MANUAL PAYMENT
# POST /api/payments/admin/verify-manual/{reference}/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_verify_manual(request, reference):
    """
    Staff-only: Manually confirms a MANUAL bank transfer payment.
    Triggers full fulfillment (subscription activation or order confirmation).
    """
    if not _is_staff(request.user):
        return Response({'error': 'Staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    try:
        payment = Payment.objects.select_related('user', 'order', 'subscription', 'vendor').get(
            reference=reference
        )
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)

    if payment.status == 'SUCCESS':
        return Response({'message': 'Payment already verified.'})

    payment.status = 'SUCCESS'
    payment.paid_at = timezone.now()
    payment.save(update_fields=['status', 'paid_at', 'updated_at'])

    try:
        PaymentCore.activate(payment)
    except Exception as exc:
        logger.error(f"[admin_verify_manual] Activation failed for {reference}: {exc}")

    # Audit log
    try:
        from accounts.audit import log_security_event
        log_security_event(
            user=request.user,
            action='ADMIN_ACTION',
            resource=f'ManualPayment/{reference} verified by {request.user.email}',
            request=request,
        )
    except Exception:
        pass

    return Response({
        'message': f'Payment {reference} verified and service activated.',
        'payment': PaymentSerializer(payment).data,
    })


# ─────────────────────────────────────────────────────────────────────────────
# ADMIN — SANDBOX TEST TRIGGER
# POST /api/payments/admin/sandbox/trigger/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def sandbox_trigger(request):
    """
    Staff-only, DEBUG mode only: Simulates a payment success or failure for testing.

    Request body:
        reference — payment reference to simulate
        action    — 'success' or 'failure'
    """
    if not _is_staff(request.user):
        return Response({'error': 'Staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    if not getattr(settings, 'DEBUG', False):
        return Response(
            {'error': 'Sandbox triggers are only available in DEBUG mode.'},
            status=status.HTTP_403_FORBIDDEN
        )

    reference = request.data.get('reference')
    action = request.data.get('action', 'success').lower()

    if not reference:
        return Response({'error': 'reference is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        payment = Payment.objects.select_related('user', 'order', 'subscription', 'vendor').get(reference=reference)
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)

    if action == 'success':
        payment.status = 'SUCCESS'
        payment.paid_at = timezone.now()
        payment.gateway_reference = f'SANDBOX_MOCK_{reference}'
        payment.payment_method = 'CARD'
        payment.gateway_response = {'sandbox': True, 'status': 'SUCCESS'}
        payment.save()
        PaymentCore.activate(payment)
        return Response({
            'message': f'[SANDBOX] Payment {reference} simulated as SUCCESS.',
            'payment': PaymentSerializer(payment).data,
        })

    elif action == 'failure':
        payment.status = 'FAILED'
        payment.gateway_response = {'sandbox': True, 'status': 'FAILED', 'reason': 'Simulated failure'}
        payment.save(update_fields=['status', 'gateway_response', 'updated_at'])

        try:
            from services.notification_service import NotificationService
            NotificationService.send_payment_failed(payment.user, payment)
        except Exception:
            pass

        return Response({
            'message': f'[SANDBOX] Payment {reference} simulated as FAILURE.',
            'payment': PaymentSerializer(payment).data,
        })

    return Response({'error': "action must be 'success' or 'failure'."}, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────────────────────
# ADMIN — WEBHOOK LOGS
# GET /api/payments/admin/webhooks/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_webhook_logs(request):
    """Staff-only: Returns recent webhook activity logs."""
    if not _is_staff(request.user):
        return Response({'error': 'Staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    qs = WebhookLog.objects.order_by('-created_at')[:200]
    return Response(WebhookLogSerializer(qs, many=True).data)


# ─────────────────────────────────────────────────────────────────────────────
# SUBSCRIPTION INITIATE (used by vendor subscription flow)
# POST /api/payments/subscription/initiate/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def subscription_initiate(request):
    """
    Initiates a subscription payment for the authenticated vendor.
    The backend determines the correct amount (first-time vs renewal).
    Frontend only sends provider and optional proof_attachment.

    Request body (multipart/form-data or JSON):
        provider        — 'monnify', 'opay', or 'manual'
        proof_attachment — file (required when provider == 'manual')
    """
    user = request.user

    if not hasattr(user, 'vendor_profile'):
        return Response({'error': 'Only vendors can subscribe to a plan.'}, status=status.HTTP_403_FORBIDDEN)

    provider = (request.data.get('provider') or 'monnify').upper()
    proof_attachment = request.FILES.get('proof_attachment') if provider == 'MANUAL' else None

    if provider == 'MANUAL' and not proof_attachment:
        return Response({'error': 'Proof of payment is required for manual bank transfers.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        result = PaymentCore.initialize(
            payment_type='SUBSCRIPTION_PAYMENT',
            entity_id=None,
            gateway=provider,
            user=user,
            request=request,
            proof_attachment=proof_attachment,
        )
    except ValueError as exc:
        return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as exc:
        logger.error(f"[subscription_initiate] Error: {exc}")
        return Response({'error': 'Subscription initialization failed. Please try again.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    payment_data = PaymentSerializer(result['payment']).data

    if result.get('is_manual'):
        return Response({
            'status': 'pending_verification',
            'provider': 'manual',
            'reference': result['reference'],
            'is_manual': True,
            'account_details': result.get('account_details'),
            'amount': result.get('amount'),
            'message': 'Your proof of payment has been submitted. Awaiting admin verification.',
            'payment': payment_data,
        }, status=status.HTTP_201_CREATED)

    return Response({
        'status': 'success',
        'provider': provider.lower(),
        'reference': result['reference'],
        'checkout_url': result['checkout_url'],
        'is_manual': False,
        'payment': payment_data,
    }, status=status.HTTP_201_CREATED)


# ─────────────────────────────────────────────────────────────────────────────
# ADMIN — LIST MANUAL PAYMENTS (with proof attachments)
# GET /api/payments/admin/manual-payments/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_list_manual_payments(request):
    """
    Staff-only: Lists all manual bank transfer payments awaiting verification.
    Includes proof_attachment URLs for admin review.
    """
    if not _is_staff(request.user):
        return Response({'error': 'Staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    qs = Payment.objects.select_related('user', 'vendor').order_by('-created_at')

    filter_status = request.query_params.get('status', 'ALL')
    if filter_status.upper() != 'ALL':
        qs = qs.filter(status=filter_status.upper())

    data = []
    for p in qs:
        proof_url = None
        if p.proof_attachment:
            proof_url = request.build_absolute_uri(p.proof_attachment.url)
        data.append({
            'id': p.id,
            'reference': p.reference,
            'status': p.status,
            'amount': str(p.amount),
            'payment_type': p.payment_type,
            'user_email': p.user.email if p.user else None,
            'vendor_name': p.vendor.business_name if p.vendor else None,
            'provider': p.gateway,
            'proof_url': proof_url,
            'created_at': p.created_at.isoformat(),
            'paid_at': p.paid_at.isoformat() if p.paid_at else None,
        })

    return Response({'count': len(data), 'results': data})


# ─────────────────────────────────────────────────────────────────────────────
# ORDER PAYMENT INITIATE
# POST /api/payments/order/initiate/
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def order_initiate(request):
    """
    Initiates a payment for an existing order.
    Called by the Checkout and SubShopCheckout pages.

    Request body (JSON or multipart/form-data):
        order_id         — ID of the order to pay for
        provider         — 'monnify', 'opay', or 'manual'
        proof_attachment — file (required when provider == 'manual')

    Response:
        checkout_url  — redirect URL for automatic gateways
        reference     — payment reference (always present)
        is_manual     — bool
    """
    from orders.models import Order

    order_id = request.data.get('order_id')
    provider = (request.data.get('provider') or 'monnify').upper()
    proof_attachment = request.FILES.get('proof_attachment') if provider == 'MANUAL' else None

    if not order_id:
        return Response({'error': 'order_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

    if provider == 'MANUAL' and not proof_attachment:
        return Response(
            {'error': 'Proof of payment is required for manual bank transfers.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        order = Order.objects.get(id=order_id)
    except Order.DoesNotExist:
        return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

    # Ensure the requesting user owns this order (or is staff)
    if not _is_staff(request.user) and order.customer != request.user:
        return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    try:
        result = PaymentCore.initialize(
            payment_type='ORDER_PAYMENT',
            entity_id=order.id,
            gateway=provider,
            user=request.user,
            request=request,
            proof_attachment=proof_attachment,
        )
    except ValueError as exc:
        return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as exc:
        logger.error(f"[order_initiate] Error for order {order_id}: {exc}")
        return Response(
            {'error': 'Payment initialization failed. Please try again.'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    payment_data = PaymentSerializer(result['payment']).data

    if result.get('is_manual'):
        return Response({
            'status': 'pending_verification',
            'provider': 'manual',
            'reference': result['reference'],
            'is_manual': True,
            'account_details': result.get('account_details'),
            'amount': result.get('amount'),
            'message': 'Your proof of payment has been submitted. Awaiting admin verification.',
            'payment': payment_data,
        }, status=status.HTTP_201_CREATED)

    return Response({
        'status': 'success',
        'provider': provider.lower(),
        'reference': result['reference'],
        'checkout_url': result.get('checkout_url'),
        'is_manual': False,
        'payment': payment_data,
    }, status=status.HTTP_201_CREATED)

