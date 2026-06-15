import uuid
import logging
from datetime import timedelta
from django.utils import timezone
from django.conf import settings

from .models import Payment, SubscriptionTransaction, WebhookLog
from services.payments.payment_service import PaymentService

logger = logging.getLogger(__name__)


class PaymentCore:
    """
    Central business logic layer for all payment operations.
    Views must call this — never raw gateway classes or model logic directly.
    """

    # ─────────────────────────────────────────────
    # Reference Generation
    # ─────────────────────────────────────────────

    @staticmethod
    def generate_reference(prefix='PAY'):
        """
        Generates a unique, collision-safe payment reference.
        Format: PAY-<timestamp_hex>-<random_4chars>
        Example: PAY-68498A1B-F3C2
        """
        ts_hex = hex(int(timezone.now().timestamp()))[2:].upper()
        rand_part = uuid.uuid4().hex[:4].upper()
        reference = f"{prefix}-{ts_hex}-{rand_part}"

        # Guarantee uniqueness (extremely unlikely to collide but safe)
        while Payment.objects.filter(reference=reference).exists():
            rand_part = uuid.uuid4().hex[:4].upper()
            reference = f"{prefix}-{ts_hex}-{rand_part}"

        return reference

    # ─────────────────────────────────────────────
    # Initialize Payment
    # ─────────────────────────────────────────────

    @classmethod
    def initialize(cls, payment_type, entity_id, gateway, user, request, proof_attachment=None):
        """
        Creates a Payment record and returns a checkout URL from the gateway.

        Args:
            payment_type (str): 'ORDER_PAYMENT' or 'SUBSCRIPTION_PAYMENT'
            entity_id (int): order.id or subscription_plan.id (ignored for subscription now)
            gateway (str): 'MONNIFY', 'OPAY', or 'MANUAL'
            user: authenticated Django user
            request: DRF request (used to build callback URL)
            proof_attachment: File object for MANUAL payments

        Returns:
            dict: {
                'payment': Payment instance,
                'checkout_url': str,
                'reference': str,
                'is_manual': bool,
            }
        """
        from orders.models import Order
        from subscriptions.models import PlatformSettings, VendorSubscription

        gateway = gateway.upper().strip()
        order = None
        subscription = None
        vendor = None
        amount = None

        if payment_type == 'ORDER_PAYMENT':
            try:
                order = Order.objects.get(id=entity_id, customer=user)
            except Order.DoesNotExist:
                raise ValueError(f"Order {entity_id} not found for this user.")
            amount = order.total_amount
            prefix = 'ORD'

        elif payment_type == 'SUBSCRIPTION_PAYMENT':
            settings_obj = PlatformSettings.objects.first()
            if not settings_obj:
                settings_obj = PlatformSettings.objects.create()
                
            vendor = getattr(user, 'vendor_profile', None)
            if not vendor:
                raise ValueError("Only vendors can purchase subscriptions.")
                
            amount = settings_obj.renewal_amount if vendor.has_completed_first_payment else settings_obj.first_payment_amount
            prefix = 'SUB'

            # Create or retrieve pending subscription
            subscription, _ = VendorSubscription.objects.get_or_create(
                vendor=vendor,
                status='Pending',
                defaults={
                    'customer': user,
                    'amount_paid': 0,
                }
            )
        else:
            raise ValueError(f"Invalid payment_type: '{payment_type}'")

        if gateway == 'MANUAL' and not proof_attachment:
            raise ValueError("Proof of payment is required for manual bank transfers.")

        reference = cls.generate_reference(prefix)

        # Determine callback URL
        frontend_base = getattr(settings, 'FRONTEND_BASE_URL', 'http://localhost:5173')
        callback_url = f"{frontend_base}/payment/verify/{reference}"

        # Build metadata for gateway
        metadata = {
            'payment_type': payment_type,
            'user_id': user.id,
            'reference': reference,
        }
        if order:
            metadata['order_id'] = order.id
        if subscription:
            metadata['subscription_id'] = subscription.id
            metadata['vendor_id'] = vendor.id

        # Create the Payment record (PENDING)
        payment = Payment.objects.create(
            user=user,
            order=order,
            subscription=subscription,
            vendor=vendor,
            payment_type=payment_type,
            gateway=gateway,
            provider=gateway.lower(),
            amount=amount,
            currency='NGN',
            reference=reference,
            status='PENDING',
            proof_attachment=proof_attachment
        )

        # Manual gateway — no external API call
        if gateway == 'MANUAL':
            return {
                'payment': payment,
                'checkout_url': None,
                'reference': reference,
                'is_manual': True,
                'account_details': getattr(settings, 'MANUAL_PAYMENT_ACCOUNT', 'Company Account'),
                'amount': str(amount),
            }

        # Call the gateway
        try:
            checkout_url = PaymentService.initialize_payment(
                gateway_name=gateway,
                reference=reference,
                amount=amount,
                email=user.email,
                callback_url=callback_url,
                metadata=metadata,
            )
        except Exception as exc:
            payment.status = 'FAILED'
            payment.save(update_fields=['status', 'updated_at'])
            logger.error(f"[PaymentCore] Gateway init failed | Ref: {reference} | {exc}")
            raise exc

        return {
            'payment': payment,
            'checkout_url': checkout_url,
            'reference': reference,
            'is_manual': False,
        }

    # ─────────────────────────────────────────────
    # Verify Payment
    # ─────────────────────────────────────────────

    @classmethod
    def verify(cls, reference):
        """
        Verifies a payment with its gateway and updates the database.
        Triggers fulfillment on success.

        Returns:
            dict: {
                'verified': bool,
                'payment': Payment instance,
                'message': str,
            }
        """
        try:
            payment = Payment.objects.select_related(
                'user', 'order', 'subscription', 'vendor'
            ).get(reference=reference)
        except Payment.DoesNotExist:
            raise ValueError(f"Payment with reference '{reference}' not found.")

        # Already processed — idempotent
        if payment.status == 'SUCCESS':
            return {'verified': True, 'payment': payment, 'message': 'Payment already confirmed.'}

        if payment.status == 'FAILED':
            return {'verified': False, 'payment': payment, 'message': 'Payment has failed. Please retry.'}

        # Manual payments await admin verification
        if payment.gateway == 'MANUAL':
            return {
                'verified': False,
                'payment': payment,
                'message': 'Manual bank transfer is awaiting admin verification.',
            }

        # Query the gateway
        try:
            result = PaymentService.verify_payment(payment.gateway, reference)
        except Exception as exc:
            logger.error(f"[PaymentCore] Gateway verify error | Ref: {reference} | {exc}")
            return {'verified': False, 'payment': payment, 'message': str(exc)}

        if result.get('verified'):
            payment.status = 'SUCCESS'
            payment.gateway_reference = result.get('gateway_reference')
            payment.payment_method = result.get('payment_method')
            payment.gateway_response = result.get('raw_response')
            payment.paid_at = timezone.now()
            payment.save(update_fields=[
                'status', 'gateway_reference', 'payment_method',
                'gateway_response', 'paid_at', 'updated_at'
            ])
            cls.activate(payment)
            return {'verified': True, 'payment': payment, 'message': 'Payment successful.'}

        # Payment not yet confirmed
        payment.status = 'PROCESSING'
        payment.gateway_response = result.get('raw_response')
        payment.save(update_fields=['status', 'gateway_response', 'updated_at'])
        return {'verified': False, 'payment': payment, 'message': 'Payment not yet confirmed by gateway.'}

    # ─────────────────────────────────────────────
    # Activate / Fulfillment
    # ─────────────────────────────────────────────

    @classmethod
    def activate(cls, payment):
        """
        Business fulfillment dispatcher called after a successful payment.
        Handles:
        - Order confirmation + stock deduction
        - Subscription activation
        - Notifications (email / in-app)
        - Audit logging
        """
        logger.info(f"[PaymentCore] Activating payment {payment.reference} ({payment.payment_type})")

        if payment.payment_type in ('SUBSCRIPTION_PAYMENT', 'subscription'):
            cls._activate_subscription(payment)
        elif payment.payment_type in ('ORDER_PAYMENT', 'order'):
            cls._activate_order(payment)
        else:
            logger.warning(f"[PaymentCore] Unknown payment_type '{payment.payment_type}' — skipping activation.")

    @classmethod
    def _activate_subscription(cls, payment):
        from subscriptions.models import VendorSubscription

        vendor = payment.vendor
        customer = payment.user

        if not vendor:
            logger.error(f"[PaymentCore] Cannot resolve vendor for payment {payment.reference}")
            return

        # Get or create the subscription
        if payment.subscription:
            sub = payment.subscription
        else:
            sub, _ = VendorSubscription.objects.get_or_create(
                vendor=vendor,
                defaults={'customer': customer, 'status': 'Pending', 'amount_paid': 0}
            )

        sub.customer = customer
        sub.amount_paid = payment.amount
        sub.status = 'Active'
        sub.start_date = timezone.now()
        sub.expiry_date = timezone.now() + timedelta(days=30)
        sub.save()
        
        vendor.is_shop_active = True
        vendor.subscription_status = 'Active'
        vendor.has_completed_first_payment = True
        vendor.save()

        # Create subscription transaction record
        SubscriptionTransaction.objects.create(
            vendor=vendor,
            plan_name='Platform Subscription',
            amount=payment.amount,
            starts_at=sub.start_date,
            expires_at=sub.expiry_date,
            payment=payment,
        )

        # Notifications
        try:
            from services.notification_service import NotificationService
            NotificationService.send_subscription_activated(customer, sub)
        except Exception as e:
            logger.error(f"[PaymentCore] Subscription notification failed: {e}")

        # Receipt email
        try:
            from services.email_service import EmailService
            user_name = customer.full_name or customer.email.split('@')[0]
            EmailService.send_receipt_email(
                user_name=user_name,
                email=customer.email,
                transaction_id=payment.reference,
                amount=f"{float(payment.amount):,.2f}",
                payment_method=payment.gateway.capitalize(),
                details=f"Platform Subscription",
            )
        except Exception as e:
            logger.error(f"[PaymentCore] Receipt email failed: {e}")

        # Audit log
        cls._audit_log(customer, payment, f"Subscription/{sub.pk}")

    @classmethod
    def _activate_order(cls, payment):
        order = payment.order
        if not order:
            logger.error(f"[PaymentCore] No order linked to payment {payment.reference}")
            return

        order.status = 'Confirmed'
        order.save(update_fields=['status', 'updated_at'])

        customer = order.customer

        # Notifications
        try:
            from services.notification_service import NotificationService
            NotificationService.send_payment_received(customer, order)
        except Exception as e:
            logger.error(f"[PaymentCore] Payment received notification failed: {e}")

        # Receipt email
        try:
            from services.email_service import EmailService
            user_name = customer.full_name or customer.email.split('@')[0]
            EmailService.send_receipt_email(
                user_name=user_name,
                email=customer.email,
                transaction_id=payment.reference,
                amount=f"{float(payment.amount):,.2f}",
                payment_method=payment.gateway.capitalize(),
                details=f"Order: ORD-{str(order.id).zfill(5)}",
            )
        except Exception as e:
            logger.error(f"[PaymentCore] Receipt email failed: {e}")

        # Audit log
        cls._audit_log(customer, payment, f"Order/{order.id}")

    @staticmethod
    def _audit_log(user, payment, resource_label):
        try:
            from accounts.audit import log_security_event
            log_security_event(
                user=user,
                action='PAYMENT_ACTION',
                resource=f"Payment/{payment.reference} | {resource_label}",
            )
        except Exception as e:
            logger.error(f"[PaymentCore] Audit log failed: {e}")

    # ─────────────────────────────────────────────
    # Process Webhook
    # ─────────────────────────────────────────────

    @classmethod
    def process_webhook(cls, gateway, payload, signature):
        """
        Validates webhook signature, logs the event, and processes payment.
        Prevents duplicate processing.

        Returns:
            dict: {'accepted': bool, 'message': str}
        """
        # Validate signature
        is_valid = PaymentService.validate_webhook(gateway, payload, signature)
        if not is_valid:
            logger.warning(f"[PaymentCore] Invalid {gateway} webhook signature rejected.")
            return {'accepted': False, 'message': 'Invalid signature'}

        # Extract reference from payload (gateway-specific key mapping)
        reference = cls._extract_webhook_reference(gateway, payload)
        event_type = cls._extract_webhook_event_type(gateway, payload)

        # Log the raw webhook event
        webhook_log = WebhookLog.objects.create(
            gateway=gateway,
            event_type=event_type or 'UNKNOWN',
            payload=payload,
            processed=False,
        )

        # Check if the event indicates success
        is_success = cls._is_webhook_success(gateway, payload)
        if not is_success or not reference:
            logger.info(f"[PaymentCore] {gateway} webhook received but not a success event.")
            return {'accepted': True, 'message': 'Webhook received — not a payment success event.'}

        try:
            payment = Payment.objects.select_related(
                'user', 'order', 'subscription', 'vendor'
            ).get(reference=reference)
        except Payment.DoesNotExist:
            logger.warning(f"[PaymentCore] Webhook: reference '{reference}' not found in DB.")
            webhook_log.event_type = f'UNKNOWN_REFERENCE_{reference}'
            webhook_log.save(update_fields=['event_type'])
            return {'accepted': True, 'message': 'Reference not found'}

        # Idempotency guard — don't process twice
        if payment.status == 'SUCCESS':
            webhook_log.processed = True
            webhook_log.save(update_fields=['processed'])
            return {'accepted': True, 'message': 'Already processed'}

        # Mark payment as successful
        payment.status = 'SUCCESS'
        payment.gateway_reference = cls._extract_webhook_gateway_reference(gateway, payload)
        payment.payment_method = cls._extract_webhook_payment_method(gateway, payload)
        payment.gateway_response = payload
        payment.paid_at = timezone.now()
        payment.save(update_fields=[
            'status', 'gateway_reference', 'payment_method',
            'gateway_response', 'paid_at', 'updated_at'
        ])

        # Fulfill
        cls.activate(payment)

        webhook_log.processed = True
        webhook_log.save(update_fields=['processed'])

        logger.info(f"[PaymentCore] Webhook processed successfully for {reference}")
        return {'accepted': True, 'message': 'Payment processed'}

    @staticmethod
    def _extract_webhook_reference(gateway, payload):
        """Maps gateway-specific payload keys to our reference field."""
        if gateway == 'MONNIFY':
            return payload.get('eventData', {}).get('paymentReference')
        elif gateway == 'OPAY':
            inner = payload.get('payload', payload)
            return inner.get('reference')
        return payload.get('reference') or payload.get('data', {}).get('reference')

    @staticmethod
    def _extract_webhook_gateway_reference(gateway, payload):
        if gateway == 'MONNIFY':
            return payload.get('eventData', {}).get('transactionReference')
        elif gateway == 'OPAY':
            inner = payload.get('payload', payload)
            return inner.get('orderNo')
        return None

    @staticmethod
    def _extract_webhook_payment_method(gateway, payload):
        if gateway == 'MONNIFY':
            source = payload.get('eventData', {}).get('paymentMethod', 'CARD')
            method_map = {'CARD': 'CARD', 'ACCOUNT_TRANSFER': 'BANK_TRANSFER', 'USSD': 'USSD'}
            return method_map.get(source, 'CARD')
        elif gateway == 'OPAY':
            # OPay Cashier webhooks default to CARD
            return 'CARD'
        return None

    @staticmethod
    def _extract_webhook_event_type(gateway, payload):
        if gateway == 'MONNIFY':
            return payload.get('eventType')
        elif gateway == 'OPAY':
            return payload.get('payload', payload).get('status')
        return payload.get('event')

    @staticmethod
    def _is_webhook_success(gateway, payload):
        if gateway == 'MONNIFY':
            return payload.get('eventType') == 'SUCCESSFUL_TRANSACTION'
        elif gateway == 'OPAY':
            inner = payload.get('payload', payload)
            return inner.get('status') in ('SUCCESSFUL', 'SUCCESS')
        return False

    # ─────────────────────────────────────────────
    # Retry Failed Payment
    # ─────────────────────────────────────────────

    @classmethod
    def retry(cls, reference, new_gateway, user):
        """
        Creates a new payment attempt for a failed payment.
        Cancels the old record and creates a fresh one.

        Returns:
            dict: same shape as initialize()
        """
        try:
            old_payment = Payment.objects.get(reference=reference, user=user)
        except Payment.DoesNotExist:
            raise ValueError(f"Payment '{reference}' not found for this user.")

        if old_payment.status == 'SUCCESS':
            raise ValueError("Cannot retry an already successful payment.")

        # Mark old payment cancelled
        old_payment.status = 'CANCELLED'
        old_payment.save(update_fields=['status', 'updated_at'])

        # Re-initialize with same type/entity, new gateway
        entity_id = None
        if old_payment.payment_type in ('ORDER_PAYMENT', 'order') and old_payment.order:
            entity_id = old_payment.order.id
            ptype = 'ORDER_PAYMENT'
        elif old_payment.payment_type in ('SUBSCRIPTION_PAYMENT', 'subscription') and old_payment.subscription:
            entity_id = old_payment.subscription.id
            ptype = 'SUBSCRIPTION_PAYMENT'
        else:
            raise ValueError("Cannot determine entity for retry.")

        return cls.initialize(
            payment_type=ptype,
            entity_id=entity_id,
            gateway=new_gateway,
            user=user,
            request=None,
        )
