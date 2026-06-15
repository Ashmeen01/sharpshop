import logging
import os
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils.html import strip_tags
from django.conf import settings
from email.mime.image import MIMEImage

logger = logging.getLogger(__name__)

class EmailService:
    @staticmethod
    def _send_html_email(subject, template_name, context, recipient_list):
        """
        Helper method to render and send a styled HTML email with a plain-text fallback.
        Embeds the logo as a CID inline attachment.
        """
        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'Sharp Shop <alameenrabiu99@gmail.com>')
        
        try:
            # Render HTML body using Django template system
            html_content = render_to_string(template_name, context)
            # Create a clean plain-text fallback
            text_content = strip_tags(html_content)
            
            # Setup Email message
            msg = EmailMultiAlternatives(
                subject=subject,
                body=text_content,
                from_email=from_email,
                to=recipient_list
            )
            msg.attach_alternative(html_content, "text/html")

            # Inline CID Logo Attachment
            # Resolves the local/localhost missing logo block in external email clients (e.g. Gmail)
            logo_path = os.path.join(settings.BASE_DIR.parent, 'Frontend', 'public', 'starnoor.webp')
            if os.path.exists(logo_path):
                try:
                    with open(logo_path, 'rb') as f:
                        logo_data = f.read()
                    mime_image = MIMEImage(logo_data)
                    mime_image.add_header('Content-ID', '<logo>')
                    mime_image.add_header('Content-Disposition', 'inline', filename='starnoor.webp')
                    msg.attach(mime_image)
                except Exception as img_err:
                    logger.error(f"Failed to attach inline logo: {str(img_err)}")

            msg.send(fail_silently=False)
            logger.info(f"HTML Email '{subject}' successfully sent to {recipient_list}")
            return True
        except Exception as e:
            logger.error(f"Failed to send HTML Email '{subject}' to {recipient_list}: {str(e)}")
            # In local debug mode, output email body to terminal to assist testing
            if getattr(settings, 'DEBUG', False):
                print("\n" + "="*80)
                print(f"[SMTP FALLBACK LOGGER] Failed to send email to: {recipient_list}")
                print(f"Error: {str(e)}")
                print(f"Subject: {subject}")
                print(f"Template: {template_name}")
                print(f"Context: {context}")
                print("="*80 + "\n")
            raise e

    @classmethod
    def send_email(cls, subject, template_name, context, recipient_list):
        """
        Generic send email method as requested in Phase 3.
        """
        return cls._send_html_email(subject, template_name, context, recipient_list)

    @classmethod
    def send_password_reset_email(cls, user_name, email, otp, reset_url):
        """
        Sends password reset email containing OTP and direct reset URL.
        """
        subject = "Sharp Shop Password Reset"
        context = {
            'user_name': user_name,
            'otp': otp,
            'reset_url': reset_url
        }
        return cls._send_html_email(subject, 'emails/password_reset.html', context, [email])

    @classmethod
    def send_verification_email(cls, user_name, email, verification_url):
        """
        Sends account email verification link to new users.
        """
        subject = "Verify Your Sharp Shop Account"
        context = {
            'user_name': user_name,
            'verification_url': verification_url
        }
        return cls._send_html_email(subject, 'emails/email_verification.html', context, [email])

    @classmethod
    def send_order_created_email(cls, user_name, email, order_number, amount, order_url):
        """
        Sends order confirmation email with order number and tracking link.
        """
        subject = "Order Created Successfully"
        context = {
            'user_name': user_name,
            'order_number': order_number,
            'amount': amount,
            'order_url': order_url
        }
        return cls._send_html_email(subject, 'emails/order_created.html', context, [email])

    @classmethod
    def send_payment_received_email(cls, user_name, email, order_number, amount, order_url):
        """
        Sends receipt summary after payment is confirmed.
        """
        subject = "Payment Received Successfully"
        context = {
            'user_name': user_name,
            'order_number': order_number,
            'amount': amount,
            'order_url': order_url
        }
        return cls._send_html_email(subject, 'emails/payment_received.html', context, [email])

    @classmethod
    def send_vendor_approved_email(cls, user_name, email, order_number, track_url):
        """
        Sends vendor approval notification link.
        """
        subject = "Order Approved"
        context = {
            'user_name': user_name,
            'order_number': order_number,
            'track_url': track_url
        }
        return cls._send_html_email(subject, 'emails/vendor_approved.html', context, [email])

    @classmethod
    def send_subscription_expired_email(cls, user_name, email, renew_url):
        """
        Sends notification that subscription has expired.
        """
        subject = "Subscription Expired"
        context = {
            'user_name': user_name,
            'renew_url': renew_url
        }
        return cls._send_html_email(subject, 'emails/subscription_expired.html', context, [email])

    @classmethod
    def send_subscription_activated_email(cls, user_name, email, plan_name, amount, start_date, expiry_date):
        """
        Sends notification that subscription is activated.
        """
        subject = "Subscription Activated Successfully"
        context = {
            'user_name': user_name,
            'plan_name': plan_name,
            'amount': amount,
            'start_date': start_date,
            'expiry_date': expiry_date,
            'status': 'Active',
            'dashboard_url': 'http://localhost:8080/dashboard'
        }
        return cls._send_html_email(subject, 'emails/subscription_activated.html', context, [email])

    @classmethod
    def send_welcome_email(cls, user_name, email, is_vendor=False):
        """
        Sends a welcome email to newly registered users and vendors.
        is_vendor flag determines which CTA and instructions are shown.
        """
        subject = "Welcome to Sharp Shop! 🎉"
        context = {
            'user_name': user_name,
            'is_vendor': is_vendor,
            'dashboard_url': 'http://localhost:8080/dashboard' if is_vendor else 'http://localhost:8080/marketplace',
        }
        return cls._send_html_email(subject, 'emails/welcome.html', context, [email])

    @classmethod
    def send_receipt_email(cls, user_name, email, transaction_id, amount, payment_method, details=None):
        """
        Sends a payment receipt email after a successful payment.
        transaction_id: reference number (e.g. ORD-00001 or SUB-00001)
        amount: formatted amount string (e.g. '25,000.00')
        payment_method: e.g. 'Monnify', 'OPay', 'Manual Transfer'
        details: optional extra info (e.g. plan name, order summary)
        """
        from django.utils import timezone
        subject = f"Payment Receipt – Sharp Shop"
        context = {
            'user_name': user_name,
            'transaction_id': transaction_id,
            'amount': amount,
            'payment_method': payment_method,
            'details': details,
            'payment_date': timezone.now().strftime('%d %b %Y, %I:%M %p'),
            'dashboard_url': 'http://localhost:8080/dashboard',
        }
        return cls._send_html_email(subject, 'emails/receipt.html', context, [email])

    @classmethod
    def send_order_status_email(cls, user_name, email, order_number, status, details=None):
        """
        Sends an order status update email when an order transitions to a new status.
        status: One of 'Confirmed', 'Collected', 'Delivered', 'Cancelled', 'Rejected', or any custom status.
        details: optional message to include (e.g. tracking number)
        """
        subject_map = {
            'Confirmed': f'Order Confirmed – {order_number}',
            'Collected': f'Order Collected – {order_number}',
            'Delivered': f'Order Delivered – {order_number}',
            'Cancelled': f'Order Cancelled – {order_number}',
            'Rejected': f'Order Rejected – {order_number}',
        }
        subject = subject_map.get(status, f'Order Status Update – {order_number}')
        context = {
            'user_name': user_name,
            'order_number': order_number,
            'status': status,
            'details': details,
            'order_url': f'http://localhost:8080/orders/{order_number}',
        }
        return cls._send_html_email(subject, 'emails/order_status.html', context, [email])
