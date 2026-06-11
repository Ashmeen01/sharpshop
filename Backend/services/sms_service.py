import logging
import requests
from django.conf import settings
from django.utils.module_loading import import_string

logger = logging.getLogger(__name__)

# ====================================================
# SMS Provider Abstraction
# ====================================================
class SMSProvider:
    provider_name = 'unknown'

    def send(self, to: str, body: str) -> bool:
        raise NotImplementedError("SMS Providers must implement the send() method.")


class MockSMSProvider(SMSProvider):
    """
    Console/Terminal logging fallback provider for local testing and development.
    All SMS messages are logged to the terminal instead of being dispatched.
    """
    provider_name = 'mock'

    def send(self, to: str, body: str) -> bool:
        print("\n" + "="*80)
        print(f"[SMS DISPATCH MOCK] To: {to}")
        print(f"Content: {body}")
        print("="*80 + "\n")
        return True


class TwilioSMSProvider(SMSProvider):
    """
    Twilio SMS integration using the Twilio REST API via HTTP requests.
    Required settings:
      - TWILIO_ACCOUNT_SID
      - TWILIO_AUTH_TOKEN
      - TWILIO_PHONE_NUMBER (your Twilio-purchased sender number)
    """
    provider_name = 'twilio'

    def send(self, to: str, body: str) -> bool:
        account_sid = getattr(settings, 'TWILIO_ACCOUNT_SID', '')
        auth_token = getattr(settings, 'TWILIO_AUTH_TOKEN', '')
        from_number = getattr(settings, 'TWILIO_PHONE_NUMBER', '')

        if not account_sid or not auth_token or not from_number:
            logger.error("Twilio credentials are not configured. Check TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER in settings.")
            return False

        url = f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Messages.json"
        payload = {
            "To": to,
            "From": from_number,
            "Body": body
        }

        try:
            response = requests.post(url, data=payload, auth=(account_sid, auth_token), timeout=10)
            if response.status_code in (200, 201):
                logger.info(f"Twilio SMS sent to {to}. SID: {response.json().get('sid')}")
                return True
            else:
                logger.error(f"Twilio SMS failed to {to}. Status: {response.status_code}. Body: {response.text}")
                return False
        except requests.RequestException as e:
            logger.error(f"Twilio HTTP request failed to {to}: {str(e)}")
            return False


class TermiiSMSProvider(SMSProvider):
    """
    Termii SMS integration using the Termii REST API.
    Documentation: https://developers.termii.com/messaging
    Required settings:
      - TERMII_API_KEY
      - TERMII_SENDER_ID (alphanumeric sender ID approved by Termii)
    """
    provider_name = 'termii'

    def send(self, to: str, body: str) -> bool:
        api_key = getattr(settings, 'TERMII_API_KEY', '')
        sender_id = getattr(settings, 'TERMII_SENDER_ID', 'SharpShop')

        if not api_key:
            logger.error("Termii API key is not configured. Check TERMII_API_KEY in settings.")
            return False

        url = "https://api.ng.termii.com/api/sms/send"
        payload = {
            "to": to,
            "from": sender_id,
            "sms": body,
            "type": "plain",
            "channel": "generic",
            "api_key": api_key,
        }

        try:
            response = requests.post(url, json=payload, timeout=10)
            data = response.json()
            if response.status_code == 200 and data.get('code') == 'ok':
                logger.info(f"Termii SMS sent to {to}. Message ID: {data.get('message_id')}")
                return True
            else:
                logger.error(f"Termii SMS failed to {to}. Response: {data}")
                return False
        except requests.RequestException as e:
            logger.error(f"Termii HTTP request failed to {to}: {str(e)}")
            return False


class AfricasTalkingSMSProvider(SMSProvider):
    """
    Africa's Talking SMS integration via their REST API.
    Documentation: https://developers.africastalking.com/docs/sms/sending
    Required settings:
      - AT_USERNAME   (your Africa's Talking username)
      - AT_API_KEY    (your Africa's Talking API key)
      - AT_SENDER_ID  (optional: registered short-code / sender ID)
    """
    provider_name = 'africastalking'

    def send(self, to: str, body: str) -> bool:
        username = getattr(settings, 'AT_USERNAME', '')
        api_key = getattr(settings, 'AT_API_KEY', '')
        sender_id = getattr(settings, 'AT_SENDER_ID', None)

        if not username or not api_key:
            logger.error("Africa's Talking credentials are not configured. Check AT_USERNAME, AT_API_KEY in settings.")
            return False

        url = "https://api.africastalking.com/version1/messaging"
        headers = {
            "apiKey": api_key,
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
        }
        payload = {
            "username": username,
            "to": to,
            "message": body,
        }
        if sender_id:
            payload["from"] = sender_id

        try:
            response = requests.post(url, data=payload, headers=headers, timeout=10)
            data = response.json()
            sms_data = data.get("SMSMessageData", {})
            recipients = sms_data.get("Recipients", [])
            if recipients and recipients[0].get("status") == "Success":
                logger.info(f"Africa's Talking SMS sent to {to}. MessageID: {recipients[0].get('messageId')}")
                return True
            else:
                logger.error(f"Africa's Talking SMS failed to {to}. Response: {data}")
                return False
        except requests.RequestException as e:
            logger.error(f"Africa's Talking HTTP request failed to {to}: {str(e)}")
            return False


# ====================================================
# SMS Service
# ====================================================
class SMSService:
    _provider_instance = None

    @classmethod
    def get_provider(cls) -> SMSProvider:
        if cls._provider_instance is None:
            # Dynamically import provider from settings if defined
            provider_path = getattr(
                settings,
                'SMS_PROVIDER_CLASS',
                'services.sms_service.MockSMSProvider'
            )
            try:
                provider_class = import_string(provider_path)
                cls._provider_instance = provider_class()
                logger.info(f"Initialized SMS Provider: {provider_path}")
            except Exception as e:
                logger.error(f"Failed to load SMS Provider '{provider_path}': {str(e)}. Falling back to MockSMSProvider.")
                cls._provider_instance = MockSMSProvider()
        return cls._provider_instance

    @classmethod
    def _log_sms(cls, recipient: str, message: str, status: str, provider_name: str):
        """Persist every SMS dispatch attempt to the SMSLog database table."""
        try:
            from accounts.models import SMSLog
            SMSLog.objects.create(
                recipient=recipient,
                message=message,
                status=status,
                provider=provider_name,
            )
        except Exception as log_err:
            logger.error(f"Failed to write SMSLog: {str(log_err)}")

    @classmethod
    def send_sms(cls, to: str, body: str) -> bool:
        provider = cls.get_provider()
        try:
            success = provider.send(to, body)
            status = 'SENT' if success else 'FAILED'
        except Exception as e:
            logger.error(f"SMS send failed to {to}: {str(e)}")
            success = False
            status = 'FAILED'

        cls._log_sms(
            recipient=to,
            message=body,
            status=status,
            provider_name=provider.provider_name,
        )
        return success

    @classmethod
    def send_otp_sms(cls, phone_number: str, otp_code: str) -> bool:
        """Send a one-time password via SMS for login/reset/registration."""
        body = f"Sharp Shop OTP: {otp_code}\nValid for 10 minutes. Do not share this code with anyone."
        return cls.send_sms(phone_number, body)

    @classmethod
    def send_order_created_sms(cls, user_name: str, phone_number: str, order_number: str) -> bool:
        body = f"Sharp Shop:\nOrder {order_number} created successfully. We will notify you of any updates."
        return cls.send_sms(phone_number, body)

    @classmethod
    def send_payment_received_sms(cls, user_name: str, phone_number: str, order_number: str) -> bool:
        body = f"Sharp Shop:\nPayment received for order {order_number}. Your order is now confirmed."
        return cls.send_sms(phone_number, body)

    @classmethod
    def send_vendor_approved_sms(cls, user_name: str, phone_number: str, order_number: str) -> bool:
        body = f"Sharp Shop:\nYour order {order_number} has been approved by the vendor."
        return cls.send_sms(phone_number, body)

    @classmethod
    def send_subscription_expired_sms(cls, user_name: str, phone_number: str) -> bool:
        body = "Sharp Shop:\nYour subscription has expired. Renew now to keep your shop visible."
        return cls.send_sms(phone_number, body)

    @classmethod
    def send_subscription_activated_sms(cls, user_name: str, phone_number: str, plan_name: str, expiry_date: str) -> bool:
        body = f"Sharp Shop:\nSubscription ({plan_name}) activated until {expiry_date}. Your shop is now live!"
        return cls.send_sms(phone_number, body)

    @classmethod
    def send_order_status_sms(cls, phone_number: str, order_number: str, status: str) -> bool:
        status_messages = {
            'Confirmed': f"Sharp Shop:\nOrder {order_number} has been confirmed.",
            'Collected': f"Sharp Shop:\nOrder {order_number} has been collected.",
            'Delivered': f"Sharp Shop:\nOrder {order_number} has been delivered. Enjoy!",
            'Cancelled': f"Sharp Shop:\nOrder {order_number} has been cancelled.",
            'Rejected': f"Sharp Shop:\nOrder {order_number} has been rejected.",
        }
        body = status_messages.get(status, f"Sharp Shop:\nOrder {order_number} status updated to: {status}.")
        return cls.send_sms(phone_number, body)
