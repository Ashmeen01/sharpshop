from django.test import TestCase, override_settings
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from decimal import Decimal
import json

from payments.models import Payment, SubscriptionTransaction, WebhookLog, Refund, RefundAuditLog
from payments.core import PaymentCore
from orders.models import Order
from subscriptions.models import SubscriptionPlan, VendorSubscription
from vendors.models import Vendor

User = get_user_model()


class PaymentCoreTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email='testuser@sharpshop.com',
            password='testpassword123',
            full_name='Test Customer'
        )
        self.vendor_user = User.objects.create_user(
            email='vendoruser@sharpshop.com',
            password='testpassword123',
            full_name='Test Vendor Owner',
            is_vendor=True
        )
        self.vendor = Vendor.objects.create(
            user=self.vendor_user,
            full_name='Test Vendor Owner',
            business_name='Test Business',
            phone='08012345678',
            state='Lagos',
            local_government='Ikeja',
            address='123 Main St'
        )
        
        # Order setup
        self.order = Order.objects.create(
            vendor=self.vendor,
            customer=self.user,
            full_name='Test Customer',
            email='testuser@sharpshop.com',
            phone='09012345678',
            address='Customer Address',
            total_amount=Decimal('5000.00'),
            status='Pending'
        )

        # Subscription Setup
        self.plan = SubscriptionPlan.objects.create(
            name='Standard',
            price=Decimal('10000.00'),
            description='Standard seller benefits',
            is_premium=True
        )

    def test_generate_reference(self):
        ref1 = PaymentCore.generate_reference('ORD')
        ref2 = PaymentCore.generate_reference('SUB')
        
        self.assertTrue(ref1.startswith('ORD-'))
        self.assertTrue(ref2.startswith('SUB-'))
        self.assertNotEqual(ref1, ref2)

    @override_settings(DEBUG=True)
    def test_initialize_order_payment_monnify(self):
        result = PaymentCore.initialize(
            payment_type='ORDER_PAYMENT',
            entity_id=self.order.id,
            gateway='MONNIFY',
            user=self.user,
            request=None
        )

        self.assertIn('payment', result)
        self.assertIn('checkout_url', result)
        self.assertIn('reference', result)
        self.assertFalse(result['is_manual'])
        self.assertTrue(result['checkout_url'].startswith('http'))
        
        # Check DB
        payment = Payment.objects.get(reference=result['reference'])
        self.assertEqual(payment.user, self.user)
        self.assertEqual(payment.order, self.order)
        self.assertEqual(payment.amount, Decimal('5000.00'))
        self.assertEqual(payment.status, 'PENDING')
        self.assertEqual(payment.gateway, 'MONNIFY')

    @override_settings(DEBUG=True)
    def test_initialize_subscription_payment_opay(self):
        result = PaymentCore.initialize(
            payment_type='SUBSCRIPTION_PAYMENT',
            entity_id=self.plan.id,
            gateway='OPAY',
            user=self.vendor_user,
            request=None
        )

        self.assertIn('payment', result)
        self.assertEqual(result['payment'].payment_type, 'SUBSCRIPTION_PAYMENT')
        self.assertEqual(result['payment'].amount, Decimal('10000.00'))
        
        # Verify VendorSubscription was created/fetched
        sub = VendorSubscription.objects.get(vendor=self.vendor)
        self.assertEqual(sub.plan, self.plan)
        self.assertEqual(sub.status, 'Pending')

    @override_settings(DEBUG=True)
    def test_initialize_manual_payment(self):
        result = PaymentCore.initialize(
            payment_type='ORDER_PAYMENT',
            entity_id=self.order.id,
            gateway='MANUAL',
            user=self.user,
            request=None
        )

        self.assertTrue(result['is_manual'])
        self.assertIsNone(result['checkout_url'])
        self.assertIn('account_details', result)
        
        payment = Payment.objects.get(reference=result['reference'])
        self.assertEqual(payment.gateway, 'MANUAL')
        self.assertEqual(payment.status, 'PENDING')

    @override_settings(DEBUG=True)
    def test_verify_successful_payment_order(self):
        result_init = PaymentCore.initialize(
            payment_type='ORDER_PAYMENT',
            entity_id=self.order.id,
            gateway='MONNIFY',
            user=self.user,
            request=None
        )
        
        # Call verify
        verify_result = PaymentCore.verify(result_init['reference'])
        self.assertTrue(verify_result['verified'])
        self.assertEqual(verify_result['payment'].status, 'SUCCESS')
        
        # Verify order state is updated to Confirmed (fulfillment)
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, 'Confirmed')

    @override_settings(DEBUG=True)
    def test_verify_successful_payment_subscription(self):
        result_init = PaymentCore.initialize(
            payment_type='SUBSCRIPTION_PAYMENT',
            entity_id=self.plan.id,
            gateway='OPAY',
            user=self.vendor_user,
            request=None
        )
        
        # Verify
        verify_result = PaymentCore.verify(result_init['reference'])
        self.assertTrue(verify_result['verified'])
        
        # Check VendorSubscription status -> Active
        sub = VendorSubscription.objects.get(vendor=self.vendor)
        self.assertEqual(sub.status, 'Active')
        
        # Check SubscriptionTransaction created
        tx = SubscriptionTransaction.objects.filter(vendor=self.vendor).first()
        self.assertIsNotNone(tx)
        self.assertEqual(tx.plan_name, self.plan.name)
        self.assertEqual(tx.amount, Decimal('10000.00'))

    @override_settings(DEBUG=True)
    def test_webhook_processing_success(self):
        payment = Payment.objects.create(
            user=self.user,
            order=self.order,
            payment_type='ORDER_PAYMENT',
            gateway='MONNIFY',
            amount=Decimal('5000.00'),
            reference='PAY-TEST-WEBHOOK',
            status='PENDING'
        )

        payload = {
            'eventType': 'SUCCESSFUL_TRANSACTION',
            'eventData': {
                'paymentReference': 'PAY-TEST-WEBHOOK',
                'transactionReference': 'MNFY-TRX-1234',
                'paymentStatus': 'PAID',
                'paymentMethod': 'CARD'
            }
        }

        webhook_result = PaymentCore.process_webhook('MONNIFY', payload, 'mock_signature')
        self.assertTrue(webhook_result['accepted'])
        
        # Check payment updated
        payment.refresh_from_db()
        self.assertEqual(payment.status, 'SUCCESS')
        self.assertEqual(payment.gateway_reference, 'MNFY-TRX-1234')
        
        # Check fulfillment
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, 'Confirmed')

        # Check webhook log is created and marked processed
        log = WebhookLog.objects.get(gateway='MONNIFY', processed=True)
        self.assertEqual(log.event_type, 'SUCCESSFUL_TRANSACTION')

    @override_settings(DEBUG=True)
    def test_retry_payment(self):
        payment = Payment.objects.create(
            user=self.user,
            order=self.order,
            payment_type='ORDER_PAYMENT',
            gateway='MONNIFY',
            amount=Decimal('5000.00'),
            reference='PAY-FAILED-1',
            status='FAILED'
        )

        retry_result = PaymentCore.retry('PAY-FAILED-1', 'OPAY', self.user)
        self.assertIn('payment', retry_result)
        self.assertNotEqual(retry_result['reference'], 'PAY-FAILED-1')
        
        # Verify old payment is cancelled
        payment.refresh_from_db()
        self.assertEqual(payment.status, 'CANCELLED')
        
        # Verify new payment is pending
        new_payment = Payment.objects.get(reference=retry_result['reference'])
        self.assertEqual(new_payment.status, 'PENDING')
        self.assertEqual(new_payment.gateway, 'OPAY')


class PaymentApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='testuser@sharpshop.com',
            password='testpassword123',
            full_name='Test Customer'
        )
        self.staff_user = User.objects.create_superuser(
            email='admin@sharpshop.com',
            password='adminpassword123',
            full_name='Admin Staff'
        )
        self.vendor_user = User.objects.create_user(
            email='vendoruser@sharpshop.com',
            password='testpassword123',
            full_name='Test Vendor Owner',
            is_vendor=True
        )
        self.vendor = Vendor.objects.create(
            user=self.vendor_user,
            full_name='Test Vendor Owner',
            business_name='Test Business',
            phone='08012345678',
            state='Lagos',
            local_government='Ikeja',
            address='123 Main St'
        )
        
        # Order setup
        self.order = Order.objects.create(
            vendor=self.vendor,
            customer=self.user,
            full_name='Test Customer',
            email='testuser@sharpshop.com',
            phone='09012345678',
            address='Customer Address',
            total_amount=Decimal('5000.00'),
            status='Pending'
        )

    @override_settings(DEBUG=True)
    def test_api_initialize_payment(self):
        self.client.force_authenticate(user=self.user)
        url = reverse('payments:payment-initialize')
        data = {
            'payment_type': 'ORDER_PAYMENT',
            'entity_id': self.order.id,
            'gateway': 'MONNIFY'
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'success')
        self.assertIn('payment_url', response.data)
        self.assertIn('reference', response.data)

    @override_settings(DEBUG=True)
    def test_api_verify_payment(self):
        payment = Payment.objects.create(
            user=self.user,
            order=self.order,
            payment_type='ORDER_PAYMENT',
            gateway='MONNIFY',
            amount=Decimal('5000.00'),
            reference='PAY-API-VERIFY',
            status='PENDING'
        )
        
        self.client.force_authenticate(user=self.user)
        url = reverse('payments:payment-verify')
        data = {'reference': 'PAY-API-VERIFY'}
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['verified'])

    @override_settings(DEBUG=True)
    def test_api_retry_payment(self):
        payment = Payment.objects.create(
            user=self.user,
            order=self.order,
            payment_type='ORDER_PAYMENT',
            gateway='MONNIFY',
            amount=Decimal('5000.00'),
            reference='PAY-API-FAILED',
            status='FAILED'
        )
        
        self.client.force_authenticate(user=self.user)
        url = reverse('payments:payment-retry')
        data = {
            'reference': 'PAY-API-FAILED',
            'gateway': 'OPAY'
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'success')

    def test_api_payment_receipt_pdf(self):
        payment = Payment.objects.create(
            user=self.user,
            order=self.order,
            payment_type='ORDER_PAYMENT',
            gateway='MONNIFY',
            amount=Decimal('5000.00'),
            reference='PAY-RECEIPT-TEST',
            status='SUCCESS',
            paid_at=timezone.now()
        )
        
        self.client.force_authenticate(user=self.user)
        url = reverse('payments:payment-receipt', kwargs={'payment_id': payment.id})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response['Content-Type'], 'application/pdf')
        self.assertTrue(len(response.content) > 0)

    @override_settings(DEBUG=True)
    def test_api_webhooks(self):
        payment = Payment.objects.create(
            user=self.user,
            order=self.order,
            payment_type='ORDER_PAYMENT',
            gateway='OPAY',
            amount=Decimal('5000.00'),
            reference='PAY-OPAY-WEBHOOK',
            status='PENDING'
        )

        url = reverse('payments:webhook-opay')
        payload = {
            'payload': {
                'reference': 'PAY-OPAY-WEBHOOK',
                'status': 'SUCCESSFUL',
                'orderNo': 'OPY-12345678'
            }
        }
        # Webhook headers
        headers = {'HTTP_HMAC_SHA512': 'mock_signature'}
        response = self.client.post(url, payload, format='json', **headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['code'], '00000')

        # Check DB
        payment.refresh_from_db()
        self.assertEqual(payment.status, 'SUCCESS')

    @override_settings(DEBUG=True)
    def test_api_refund_workflow(self):
        payment = Payment.objects.create(
            user=self.user,
            order=self.order,
            payment_type='ORDER_PAYMENT',
            gateway='MONNIFY',
            amount=Decimal('5000.00'),
            reference='PAY-REFUND-WORKFLOW',
            status='SUCCESS',
            paid_at=timezone.now()
        )

        # 1. Request Refund
        self.client.force_authenticate(user=self.user)
        url_req = reverse('payments:refund-request')
        data_req = {
            'payment_reference': 'PAY-REFUND-WORKFLOW',
            'amount': '2500.00',
            'reason': 'Customer requested partial cancellation of order items.'
        }
        response_req = self.client.post(url_req, data_req, format='json')
        self.assertEqual(response_req.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response_req.data['status'], 'PENDING')
        refund_id = response_req.data['id']

        # 2. Reject as client (Forbidden)
        url_approve = reverse('payments:refund-approve', kwargs={'refund_id': refund_id})
        response_app_forbidden = self.client.post(url_approve, {'confirmation': 'CONFIRM'}, format='json')
        self.assertEqual(response_app_forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # 3. Approve as staff
        self.client.force_authenticate(user=self.staff_user)
        url_approve = reverse('payments:refund-approve', kwargs={'refund_id': refund_id})
        response_app = self.client.post(url_approve, {'confirmation': 'CONFIRM'}, format='json')
        self.assertEqual(response_app.status_code, status.HTTP_200_OK)
        self.assertEqual(response_app.data['status'], 'REFUNDED')

        # Check payment status is REFUNDED
        payment.refresh_from_db()
        self.assertEqual(payment.status, 'REFUNDED')

    def test_api_admin_dashboard(self):
        payment_success = Payment.objects.create(
            user=self.user,
            order=self.order,
            payment_type='ORDER_PAYMENT',
            gateway='MONNIFY',
            amount=Decimal('5000.00'),
            reference='PAY-DASH-1',
            status='SUCCESS',
            paid_at=timezone.now()
        )
        payment_failed = Payment.objects.create(
            user=self.user,
            order=self.order,
            payment_type='ORDER_PAYMENT',
            gateway='OPAY',
            amount=Decimal('3000.00'),
            reference='PAY-DASH-2',
            status='FAILED'
        )

        self.client.force_authenticate(user=self.staff_user)
        url = reverse('payments:admin-dashboard')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['summary']['total_payments'], 2)
        self.assertEqual(response.data['summary']['successful_payments'], 1)
        self.assertEqual(response.data['summary']['failed_payments'], 1)
        self.assertEqual(response.data['revenue']['total'], 5000.00)

    @override_settings(DEBUG=True)
    def test_api_sandbox_trigger_endpoints(self):
        payment = Payment.objects.create(
            user=self.user,
            order=self.order,
            payment_type='ORDER_PAYMENT',
            gateway='MONNIFY',
            amount=Decimal('4500.00'),
            reference='PAY-SANDBOX-TEST',
            status='PENDING'
        )

        self.client.force_authenticate(user=self.staff_user)
        url = reverse('payments:sandbox-trigger')
        
        # 1. Success trigger
        response_success = self.client.post(url, {'reference': 'PAY-SANDBOX-TEST', 'action': 'success'}, format='json')
        self.assertEqual(response_success.status_code, status.HTTP_200_OK)
        payment.refresh_from_db()
        self.assertEqual(payment.status, 'SUCCESS')

        # 2. Failure trigger (re-create pending first)
        payment.status = 'PENDING'
        payment.save()
        response_fail = self.client.post(url, {'reference': 'PAY-SANDBOX-TEST', 'action': 'failure'}, format='json')
        self.assertEqual(response_fail.status_code, status.HTTP_200_OK)
        payment.refresh_from_db()
        self.assertEqual(payment.status, 'FAILED')
