import logging
from accounts.models import Notification, NotificationPreference
from services.email_service import EmailService
from services.sms_service import SMSService
from services.whatsapp_service import WhatsAppService

logger = logging.getLogger(__name__)

class NotificationService:
    @staticmethod
    def _get_or_create_preference(user):
        pref, _ = NotificationPreference.objects.get_or_create(user=user)
        return pref

    @classmethod
    def dispatch_notification(cls, user, title, message, notification_type, channel, send_func, metadata=None):
        """
        Dispatches a notification on a specific channel, checking user preferences,
        creating a DB notification log entry, and tracking delivery status.
        """
        pref = cls._get_or_create_preference(user)
        
        # Check preference override
        if channel == 'EMAIL' and not pref.email_enabled:
            return None
        if channel == 'SMS' and not pref.sms_enabled:
            return None
        if channel == 'WHATSAPP' and not pref.whatsapp_enabled:
            return None
        if channel == 'IN_APP' and not pref.in_app_enabled:
            return None

        # 1. Create Notification Log entry as PENDING
        noti_record = Notification.objects.create(
            user=user,
            title=title,
            message=message,
            notification_type=notification_type,
            channel=channel,
            status='PENDING',
            metadata=metadata
        )

        try:
            # 2. Execute send action (except for In-App which is instant)
            if channel == 'IN_APP':
                success = True
            else:
                success = send_func()

            # 3. Update Status
            noti_record.status = 'SENT' if success else 'FAILED'
            noti_record.save()
            return noti_record
        except Exception as e:
            logger.error(f"Failed dispatching {channel} notification to {user.email}: {str(e)}")
            noti_record.status = 'FAILED'
            noti_record.save()
            return noti_record

    @classmethod
    def send_order_created(cls, user, order, email=True, sms=False, whatsapp=False, in_app=True):
        """
        Triggers ORDER_CREATED notification.
        """
        title = "Order Created Successfully"
        user_name = user.full_name or user.email.split('@')[0]
        order_number = getattr(order, 'id', str(order))
        amount = str(getattr(order, 'total_amount', '0.00'))
        
        message = f"Hello {user_name}, your order #{order_number} has been received successfully."

        metadata = {
            'order_id': order_number,
            'amount': amount
        }

        # 1. In-App Notification
        if in_app:
            cls.dispatch_notification(user, title, message, 'ORDER_CREATED', 'IN_APP', lambda: True, metadata)

        # 2. Email Notification
        if email:
            order_url = f"http://localhost:5173/my-orders"
            send_func = lambda: EmailService.send_order_created_email(
                user_name=user_name,
                email=user.email,
                order_number=order_number,
                amount=amount,
                order_url=order_url
            )
            cls.dispatch_notification(user, title, message, 'ORDER_CREATED', 'EMAIL', send_func, metadata)

        # 3. SMS Notification
        if sms:
            phone_number = getattr(user, 'phone_number', '')
            if phone_number:
                send_func = lambda: SMSService.send_order_created_sms(user_name, phone_number, order_number)
                cls.dispatch_notification(user, title, message, 'ORDER_CREATED', 'SMS', send_func, metadata)

        # 4. WhatsApp Notification
        if whatsapp:
            phone_number = getattr(user, 'phone_number', '')
            if phone_number:
                send_func = lambda: WhatsAppService.send_order_created_whatsapp(user_name, phone_number, order_number)
                cls.dispatch_notification(user, title, message, 'ORDER_CREATED', 'WHATSAPP', send_func, metadata)

    @classmethod
    def send_payment_received(cls, user, order, email=True, sms=False, whatsapp=False, in_app=True):
        """
        Triggers PAYMENT_RECEIVED notification.
        """
        title = "Payment Received Successfully"
        user_name = user.full_name or user.email.split('@')[0]
        order_number = getattr(order, 'id', str(order))
        amount = str(getattr(order, 'total_amount', '0.00'))
        
        message = f"Hello {user_name}, we have successfully received your payment for order #{order_number}."

        metadata = {
            'order_id': order_number,
            'amount': amount
        }

        # 1. In-App
        if in_app:
            cls.dispatch_notification(user, title, message, 'PAYMENT_RECEIVED', 'IN_APP', lambda: True, metadata)

        # 2. Email
        if email:
            order_url = f"http://localhost:5173/my-orders"
            send_func = lambda: EmailService.send_payment_received_email(
                user_name=user_name,
                email=user.email,
                order_number=order_number,
                amount=amount,
                order_url=order_url
            )
            cls.dispatch_notification(user, title, message, 'PAYMENT_RECEIVED', 'EMAIL', send_func, metadata)

        # 3. SMS
        if sms:
            phone_number = getattr(user, 'phone_number', '')
            if phone_number:
                send_func = lambda: SMSService.send_payment_received_sms(user_name, phone_number, order_number)
                cls.dispatch_notification(user, title, message, 'PAYMENT_RECEIVED', 'SMS', send_func, metadata)

        # 4. WhatsApp
        if whatsapp:
            phone_number = getattr(user, 'phone_number', '')
            if phone_number:
                send_func = lambda: WhatsAppService.send_payment_received_whatsapp(user_name, phone_number, order_number)
                cls.dispatch_notification(user, title, message, 'PAYMENT_RECEIVED', 'WHATSAPP', send_func, metadata)

    @classmethod
    def send_vendor_approved(cls, user, order, email=True, sms=False, whatsapp=False, in_app=True):
        """
        Triggers VENDOR_APPROVED notification.
        """
        title = "Order Approved"
        user_name = user.full_name or user.email.split('@')[0]
        order_number = getattr(order, 'id', str(order))
        
        message = f"Hello {user_name}, your order #{order_number} has been approved and is now being processed."

        metadata = {
            'order_id': order_number
        }

        # 1. In-App
        if in_app:
            cls.dispatch_notification(user, title, message, 'VENDOR_APPROVED', 'IN_APP', lambda: True, metadata)

        # 2. Email
        if email:
            track_url = f"http://localhost:5173/my-orders"
            send_func = lambda: EmailService.send_vendor_approved_email(
                user_name=user_name,
                email=user.email,
                order_number=order_number,
                track_url=track_url
            )
            cls.dispatch_notification(user, title, message, 'VENDOR_APPROVED', 'EMAIL', send_func, metadata)

        # 3. SMS
        if sms:
            phone_number = getattr(user, 'phone_number', '')
            if phone_number:
                send_func = lambda: SMSService.send_vendor_approved_sms(user_name, phone_number, order_number)
                cls.dispatch_notification(user, title, message, 'VENDOR_APPROVED', 'SMS', send_func, metadata)

        # 4. WhatsApp
        if whatsapp:
            phone_number = getattr(user, 'phone_number', '')
            if phone_number:
                send_func = lambda: WhatsAppService.send_vendor_approved_whatsapp(user_name, phone_number, order_number)
                cls.dispatch_notification(user, title, message, 'VENDOR_APPROVED', 'WHATSAPP', send_func, metadata)

    @classmethod
    def send_subscription_expired(cls, user, subscription, email=True, sms=False, whatsapp=False, in_app=True):
        """
        Triggers SUBSCRIPTION_EXPIRED notification.
        """
        title = "Subscription Expired"
        user_name = user.full_name or user.email.split('@')[0]
        sub_id = getattr(subscription, 'id', str(subscription))
        
        message = f"Hello {user_name}, your Sharp Shop subscription has expired. Renew now to continue enjoying platform benefits."

        metadata = {
            'subscription_id': sub_id
        }

        # 1. In-App
        if in_app:
            cls.dispatch_notification(user, title, message, 'SUBSCRIPTION_EXPIRED', 'IN_APP', lambda: True, metadata)

        # 2. Email
        if email:
            renew_url = f"http://localhost:5173/dashboard/billing"
            send_func = lambda: EmailService.send_subscription_expired_email(
                user_name=user_name,
                email=user.email,
                renew_url=renew_url
            )
            cls.dispatch_notification(user, title, message, 'SUBSCRIPTION_EXPIRED', 'EMAIL', send_func, metadata)

        # 3. SMS
        if sms:
            phone_number = getattr(user, 'phone_number', '')
            if phone_number:
                send_func = lambda: SMSService.send_subscription_expired_sms(user_name, phone_number)
                cls.dispatch_notification(user, title, message, 'SUBSCRIPTION_EXPIRED', 'SMS', send_func, metadata)

        # 4. WhatsApp
        if whatsapp:
            phone_number = getattr(user, 'phone_number', '')
            if phone_number:
                send_func = lambda: WhatsAppService.send_subscription_expired_whatsapp(user_name, phone_number)
                cls.dispatch_notification(user, title, message, 'SUBSCRIPTION_EXPIRED', 'WHATSAPP', send_func, metadata)

    @classmethod
    def send_subscription_activated(cls, user, subscription, email=True, sms=False, whatsapp=False, in_app=True):
        """
        Triggers SUBSCRIPTION_ACTIVATED notification.
        """
        title = "Subscription Activated Successfully"
        user_name = user.full_name or user.email.split('@')[0]
        sub_id = getattr(subscription, 'id', str(subscription))
        plan_name = getattr(subscription.plan, 'name', 'Paid Plan') if getattr(subscription, 'plan', None) else 'Paid Plan'
        amount = str(getattr(subscription, 'amount_paid', '0.00'))
        start_date = subscription.start_date.strftime('%Y-%m-%d') if getattr(subscription, 'start_date', None) else ''
        expiry_date = subscription.expiry_date.strftime('%Y-%m-%d') if getattr(subscription, 'expiry_date', None) else ''
        
        message = f"Hello {user_name}, your Sharp Shop subscription ({plan_name}) has been successfully activated until {expiry_date}."

        metadata = {
            'subscription_id': sub_id,
            'plan_name': plan_name,
            'amount': amount,
            'expiry_date': expiry_date
        }

        # 1. In-App
        if in_app:
            cls.dispatch_notification(user, title, message, 'SUBSCRIPTION_ACTIVATED', 'IN_APP', lambda: True, metadata)

        # 2. Email
        if email:
            send_func = lambda: EmailService.send_subscription_activated_email(
                user_name=user_name,
                email=user.email,
                plan_name=plan_name,
                amount=amount,
                start_date=start_date,
                expiry_date=expiry_date
            )
            cls.dispatch_notification(user, title, message, 'SUBSCRIPTION_ACTIVATED', 'EMAIL', send_func, metadata)

        # 3. SMS
        if sms:
            phone_number = getattr(user, 'phone_number', '')
            if phone_number:
                send_func = lambda: SMSService.send_subscription_activated_sms(user_name, phone_number, plan_name, expiry_date)
                cls.dispatch_notification(user, title, message, 'SUBSCRIPTION_ACTIVATED', 'SMS', send_func, metadata)

        # 4. WhatsApp
        if whatsapp:
            phone_number = getattr(user, 'phone_number', '')
            if phone_number:
                send_func = lambda: WhatsAppService.send_subscription_activated_whatsapp(user_name, phone_number, plan_name, expiry_date)
                cls.dispatch_notification(user, title, message, 'SUBSCRIPTION_ACTIVATED', 'WHATSAPP', send_func, metadata)
