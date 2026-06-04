from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status
from rest_framework.throttling import ScopedRateThrottle
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.conf import settings
from .models import Payment, SubscriptionTransaction
from .serializers import PaymentSerializer
from .services import MonnifyService, OPayService
from vendors.models import Vendor
from orders.models import Order
from subscriptions.models import SubscriptionPlan, VendorSubscription
import uuid

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def initiate_subscription_payment(request):
    user = request.user
    vendor = getattr(user, 'vendor_profile', None)
    if not vendor:
        return Response({'error': 'Only vendors can subscribe'}, status=403)
        
    plan_id = request.data.get('plan_id')
    provider = request.data.get('provider', 'monnify') # 'monnify', 'opay', or 'manual'
    
    plan = get_object_or_404(SubscriptionPlan, id=plan_id)
    
    count = Payment.objects.filter(payment_type='subscription').count() + 1
    reference = f"SUB-{count:05d}"
    while Payment.objects.filter(reference=reference).exists():
        count += 1
        reference = f"SUB-{count:05d}"
    
    payment = Payment.objects.create(
        user=user,
        vendor=vendor,
        payment_type='subscription',
        provider=provider,
        amount=plan.price,
        reference=reference,
        status='pending'
    )
    
    if provider == 'manual':
        return Response({
            'message': 'Manual transfer initiated. Please pay to the account below.',
            'account_details': '8035932192 Aminu Rabiu Opay',
            'amount': str(plan.price),
            'reference': reference,
            'status': 'pending'
        })
        
    callback_url = f"{request.build_absolute_uri('/').replace('/api/', '/')}payment/verify/{reference}"
    
    if provider == 'opay':
        service = OPayService()
        checkout_url = service.initiate_payment(
            amount=plan.price,
            email=user.email,
            reference=reference,
            callback_url=callback_url,
            metadata={'plan_id': plan.id, 'vendor_id': vendor.id, 'type': 'subscription'}
        )
        if checkout_url:
            return Response({'checkout_url': checkout_url, 'reference': reference})
        return Response({'error': 'Failed to initiate OPay payment cashier'}, status=500)
    
    # default monnify
    service = MonnifyService()
    auth_url = service.initiate_payment(
        amount=plan.price,
        email=user.email,
        reference=reference,
        callback_url=callback_url,
        metadata={'plan_id': plan.id, 'vendor_id': vendor.id, 'type': 'subscription'}
    )
    
    if auth_url:
        return Response({'checkout_url': auth_url, 'reference': reference})
    
    return Response({'error': 'Failed to initiate payment gateway'}, status=500)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def initiate_order_payment(request):
    user = request.user
    order_id = request.data.get('order_id')
    provider = request.data.get('provider', 'monnify')
    
    order = get_object_or_404(Order, id=order_id, customer=user)
    
    count = Payment.objects.filter(payment_type='order').count() + 1
    reference = f"ORD-{count:05d}"
    while Payment.objects.filter(reference=reference).exists():
        count += 1
        reference = f"ORD-{count:05d}"
    
    payment = Payment.objects.create(
        user=user,
        order=order,
        payment_type='order',
        provider=provider,
        amount=order.total_amount,
        reference=reference,
        status='pending'
    )
    
    if provider == 'manual':
        return Response({
            'message': 'Manual transfer initiated. Please pay to the account below.',
            'account_details': '8035932192 Aminu Rabiu Opay',
            'amount': str(order.total_amount),
            'reference': reference,
            'status': 'pending'
        })
        
    callback_url = f"{request.build_absolute_uri('/').replace('/api/', '/')}payment/verify/{reference}"
    
    if provider == 'opay':
        service = OPayService()
        checkout_url = service.initiate_payment(
            amount=order.total_amount,
            email=user.email,
            reference=reference,
            callback_url=callback_url,
            metadata={'order_id': order.id, 'type': 'order'}
        )
        if checkout_url:
            return Response({'checkout_url': checkout_url, 'reference': reference})
        return Response({'error': 'Failed to initiate OPay payment cashier'}, status=500)
        
    service = MonnifyService()
    auth_url = service.initiate_payment(
        amount=order.total_amount,
        email=user.email,
        reference=reference,
        callback_url=callback_url,
        metadata={'order_id': order.id, 'type': 'order'}
    )
    
    if auth_url:
        return Response({'checkout_url': auth_url, 'reference': reference})
    
    return Response({'error': 'Failed to initiate payment gateway'}, status=500)

@api_view(['GET'])
@permission_classes([AllowAny])
def verify_payment_view(request, reference):
    payment = get_object_or_404(Payment, reference=reference)
    
    if payment.status == 'paid':
        return Response({'status': 'paid', 'message': 'Payment already confirmed'})
        
    if payment.provider == 'manual':
        return Response({'status': 'pending', 'message': 'Manual payment is awaiting admin verification'})

    if payment.provider == 'opay':
        # Webhook handles confirmation. In dev/debug we auto-confirm upon client verification page reload:
        if settings.DEBUG:
            payment.status = 'paid'
            payment.paid_at = timezone.now()
            payment.save()
            activate_payment_result(payment)
            return Response({'status': 'paid', 'message': 'Payment successful (Mock Sandbox Auto-Confirmed)'})
        return Response({'status': payment.status, 'message': f'OPay payment is {payment.status}'})

    service = MonnifyService()
    verification = service.verify_payment(reference)
    
    if verification and verification.get('requestSuccessful') and verification['responseBody']['paymentStatus'] == 'PAID':
        payment.status = 'paid'
        payment.paid_at = timezone.now()
        payment.gateway_response = verification
        payment.save()
        
        activate_payment_result(payment)
        
        return Response({'status': 'paid', 'message': 'Payment successful'})
    
    return Response({'status': 'pending', 'message': 'Payment not yet confirmed'})

@api_view(['POST'])
@permission_classes([AllowAny])
def monnify_webhook(request):
    service = MonnifyService()
    signature = request.headers.get('monnify-signature')
    
    if not service.validate_webhook(request.data, signature):
        return Response({'error': 'Invalid signature'}, status=400)
        
    event_type = request.data.get('eventType')
    if event_type == 'SUCCESSFUL_TRANSACTION':
        data = request.data.get('eventData', {})
        reference = data.get('paymentReference')
        payment = Payment.objects.filter(reference=reference).first()
        
        if payment and payment.status != 'paid':
            payment.status = 'paid'
            payment.paid_at = timezone.now()
            payment.gateway_response = request.data
            payment.save()
            activate_payment_result(payment)
            
    return Response({'status': 'received'})

@api_view(['POST'])
@permission_classes([AllowAny])
def opay_webhook(request):
    service = OPayService()
    signature = request.headers.get('opay-signature') or request.headers.get('Signature') or request.headers.get('HMAC-SHA512')
    
    if not service.validate_webhook(request.data, signature):
        return Response({'error': 'Invalid signature'}, status=400)
        
    data = request.data
    payload = data.get('payload', data)
    status_str = payload.get('status')
    reference = payload.get('reference')
    
    if status_str in ['SUCCESSFUL', 'SUCCESS'] and reference:
        payment = Payment.objects.filter(reference=reference).first()
        if payment and payment.status != 'paid':
            payment.status = 'paid'
            payment.paid_at = timezone.now()
            payment.gateway_response = data
            payment.save()
            activate_payment_result(payment)
            return Response({'code': '00000', 'message': 'SUCCESS'}, status=200)
            
    return Response({'code': '00001', 'message': 'Payment not successful or reference missing'}, status=200)

def activate_payment_result(payment):
    """
    Business logic to activate subscription or confirm order
    """
    if payment.payment_type == 'subscription':
        vendor = payment.vendor
        customer = payment.user
        
        metadata = payment.gateway_response.get('responseBody', {}).get('metadata', {}) if payment.gateway_response else {}
        if not metadata:
             metadata = payment.gateway_response.get('eventData', {}).get('metadata', {}) if payment.gateway_response else {}
        if not metadata:
             metadata = payment.gateway_response.get('payload', {}).get('metadata', {}) if payment.gateway_response else {}
        
        plan_id = metadata.get('plan_id') if metadata else None
        
        if not plan_id:
            plan = SubscriptionPlan.objects.filter(price=payment.amount).first()
        else:
            plan = SubscriptionPlan.objects.get(id=plan_id)
        
        if plan:
            sub = VendorSubscription.objects.filter(vendor=vendor, plan=plan).first()
            if not sub:
                sub = VendorSubscription(vendor=vendor, customer=customer, plan=plan)
            sub.amount_paid = payment.amount
            sub.status = 'Active'
            sub.start_date = timezone.now()
            sub.expiry_date = timezone.now() + timezone.timedelta(days=30)
            sub.save()
            
            SubscriptionTransaction.objects.create(
                vendor=vendor,
                plan_name=plan.name,
                amount=payment.amount,
                starts_at=timezone.now(),
                expires_at=timezone.now() + timezone.timedelta(days=30),
                payment=payment
            )
            
            # Send Notification + receipt email
            try:
                from services.notification_service import NotificationService
                NotificationService.send_subscription_activated(customer, sub)
            except Exception:
                pass

            try:
                from services.email_service import EmailService
                user_name = customer.full_name or customer.email.split('@')[0]
                EmailService.send_receipt_email(
                    user_name=user_name,
                    email=customer.email,
                    transaction_id=payment.reference,
                    amount=f"{float(payment.amount):,.2f}",
                    payment_method=payment.provider.capitalize(),
                    details=f"Subscription Plan: {plan.name}",
                )
            except Exception:
                pass

            # Audit log the payment
            try:
                from accounts.audit import log_security_event
                log_security_event(
                    user=customer,
                    action='PAYMENT_ACTION',
                    resource=f'Payment/{payment.reference} | Subscription/{sub.pk}',
                )
            except Exception:
                pass

    elif payment.payment_type == 'order':
        order = payment.order
        if order:
            order.status = 'Confirmed'
            order.save()
            
            # Send Notification + receipt email
            try:
                from services.notification_service import NotificationService
                NotificationService.send_payment_received(order.customer, order)
            except Exception:
                pass

            try:
                from services.email_service import EmailService
                customer = order.customer
                user_name = customer.full_name or customer.email.split('@')[0]
                EmailService.send_receipt_email(
                    user_name=user_name,
                    email=customer.email,
                    transaction_id=payment.reference,
                    amount=f"{float(payment.amount):,.2f}",
                    payment_method=payment.provider.capitalize(),
                    details=f"Order: ORD-{str(order.id).zfill(5)}",
                )
            except Exception:
                pass

            # Audit log the payment
            try:
                from accounts.audit import log_security_event
                log_security_event(
                    user=order.customer,
                    action='PAYMENT_ACTION',
                    resource=f'Payment/{payment.reference} | Order/{order.id}',
                )
            except Exception:
                pass

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_payment_list(request):
    if not request.user.is_staff:
        return Response({'error': 'Unauthorized'}, status=403)
    payments = Payment.objects.all().order_by('-created_at')
    serializer = PaymentSerializer(payments, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_verify_manual_payment(request, reference):
    if not request.user.is_staff:
        return Response({'error': 'Unauthorized'}, status=403)
    payment = get_object_or_404(Payment, reference=reference)
    if payment.status != 'paid':
        payment.status = 'paid'
        payment.paid_at = timezone.now()
        payment.save()
        activate_payment_result(payment)
    return Response({'message': 'Payment verified and service activated'})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payment_history(request):
    payments = Payment.objects.filter(user=request.user).order_by('-created_at')
    serializer = PaymentSerializer(payments, many=True)
    return Response(serializer.data)
