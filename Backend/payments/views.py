from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import Payment, SubscriptionTransaction
from .serializers import PaymentSerializer
from .services import MonnifyService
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
    provider = request.data.get('provider', 'monnify') # 'monnify' or 'manual'
    
    plan = get_object_or_404(SubscriptionPlan, id=plan_id)
    
    reference = f"SUB-{uuid.uuid4().hex[:12].upper()}"
    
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
    
    service = MonnifyService()
    # Redirect to a generic verify page on frontend
    callback_url = f"{request.build_absolute_uri('/').replace('/api/', '/')}payment/verify/{reference}"
    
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
    
    reference = f"ORD-{uuid.uuid4().hex[:12].upper()}"
    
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
        
    service = MonnifyService()
    callback_url = f"{request.build_absolute_uri('/').replace('/api/', '/')}payment/verify/{reference}"
    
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
    signature = request.headers.get('monnify-signature') # Monnify uses monnify-signature
    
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

def activate_payment_result(payment):
    """
    Business logic to activate subscription or confirm order
    """
    if payment.payment_type == 'subscription':
        vendor = payment.vendor
        metadata = payment.gateway_response.get('responseBody', {}).get('metadata', {}) if payment.gateway_response else {}
        if not metadata:
             metadata = payment.gateway_response.get('eventData', {}).get('metadata', {}) if payment.gateway_response else {}
        
        plan_id = metadata.get('plan_id')
        
        if not plan_id:
            # Fallback: find plan by amount
            plan = SubscriptionPlan.objects.filter(price=payment.amount).first()
        else:
            plan = SubscriptionPlan.objects.get(id=plan_id)
        
        if plan:
            sub, _ = VendorSubscription.objects.get_or_create(vendor=vendor, plan=plan)
            sub.payment_status = 'confirmed'
            sub.save()
            
            SubscriptionTransaction.objects.create(
                vendor=vendor,
                plan_name=plan.name,
                amount=payment.amount,
                starts_at=timezone.now(),
                expires_at=timezone.now() + timezone.timedelta(days=30),
                payment=payment
            )
            
    elif payment.payment_type == 'order':
        order = payment.order
        if order:
            order.status = 'Confirmed'
            order.save()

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
