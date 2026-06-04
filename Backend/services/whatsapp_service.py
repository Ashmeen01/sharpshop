import logging
from django.conf import settings
from django.utils.module_loading import import_string

logger = logging.getLogger(__name__)

# ====================================================
# WhatsApp Provider Abstraction
# ====================================================
class WhatsAppProvider:
    def send(self, to: str, body: str) -> bool:
        raise NotImplementedError("WhatsApp Providers must implement the send() method.")


class MockWhatsAppProvider(WhatsAppProvider):
    """
    Console/Terminal logging fallback provider for local testing and development.
    """
    def send(self, to: str, body: str) -> bool:
        print("\n" + "="*80)
        print(f"[WHATSAPP DISPATCH MOCK] To: {to}")
        print(f"Content: {body}")
        print("="*80 + "\n")
        return True


class MetaWhatsAppProvider(WhatsAppProvider):
    def send(self, to: str, body: str) -> bool:
        # Meta WhatsApp Cloud API concrete logic placeholder
        logger.info(f"Meta Cloud API sending WhatsApp to {to}: {body}")
        # In a real integration:
        # url = f"https://graph.facebook.com/{settings.META_WA_VERSION}/{settings.META_WA_PHONE_NUMBER_ID}/messages"
        # headers = {"Authorization": f"Bearer {settings.META_WA_ACCESS_TOKEN}"}
        # payload = { "messaging_product": "whatsapp", "to": to, "type": "text", "text": { "body": body } }
        # requests.post(url, headers=headers, json=payload)
        return True


class TwilioWhatsAppProvider(WhatsAppProvider):
    def send(self, to: str, body: str) -> bool:
        # Twilio WhatsApp API concrete logic placeholder
        logger.info(f"Twilio sending WhatsApp to {to}: {body}")
        return True


class TermiiWhatsAppProvider(WhatsAppProvider):
    def send(self, to: str, body: str) -> bool:
        # Termii WhatsApp API concrete logic placeholder
        logger.info(f"Termii sending WhatsApp to {to}: {body}")
        return True

# ====================================================
# WhatsApp Service
# ====================================================
class WhatsAppService:
    _provider_instance = None

    @classmethod
    def get_provider(cls) -> WhatsAppProvider:
        if cls._provider_instance is None:
            # Dynamically import provider from settings if defined
            provider_path = getattr(
                settings, 
                'WHATSAPP_PROVIDER_CLASS', 
                'services.whatsapp_service.MockWhatsAppProvider'
            )
            try:
                provider_class = import_string(provider_path)
                cls._provider_instance = provider_class()
                logger.info(f"Initialized WhatsApp Provider: {provider_path}")
            except Exception as e:
                logger.error(f"Failed to load WhatsApp Provider '{provider_path}': {str(e)}. Falling back to MockWhatsAppProvider.")
                cls._provider_instance = MockWhatsAppProvider()
        return cls._provider_instance

    @classmethod
    def send_message(cls, to: str, body: str) -> bool:
        provider = cls.get_provider()
        try:
            success = provider.send(to, body)
            logger.info(f"WhatsApp delivery status for {to}: {'Delivered' if success else 'Failed'}")
            return success
        except Exception as e:
            logger.error(f"WhatsApp delivery exception to {to}: {str(e)}")
            return False

    @classmethod
    def send_order_created_whatsapp(cls, user_name: str, phone_number: str, order_number: str) -> bool:
        body = f"Hello {user_name}, your Sharp Shop Order {order_number} has been created successfully."
        return cls.send_message(phone_number, body)

    @classmethod
    def send_payment_received_whatsapp(cls, user_name: str, phone_number: str, order_number: str) -> bool:
        body = f"Hello {user_name}, payment was successfully received for Sharp Shop Order {order_number}."
        return cls.send_message(phone_number, body)

    @classmethod
    def send_vendor_approved_whatsapp(cls, user_name: str, phone_number: str, order_number: str) -> bool:
        body = f"Hello {user_name}, your Sharp Shop Order {order_number} has been approved and is now being processed."
        return cls.send_message(phone_number, body)

    @classmethod
    def send_subscription_expired_whatsapp(cls, user_name: str, phone_number: str) -> bool:
        body = f"Hello {user_name}, your Sharp Shop subscription has expired. Please renew now to maintain access."
        return cls.send_message(phone_number, body)

    @classmethod
    def send_subscription_activated_whatsapp(cls, user_name: str, phone_number: str, plan_name: str, expiry_date: str) -> bool:
        body = f"Hello {user_name}, your Sharp Shop subscription ({plan_name}) has been activated successfully until {expiry_date}."
        return cls.send_message(phone_number, body)
