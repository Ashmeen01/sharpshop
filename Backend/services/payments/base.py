from abc import ABC, abstractmethod

class PaymentGateway(ABC):
    @abstractmethod
    def initialize_payment(self, reference, amount, email, callback_url, metadata=None):
        """
        Initiates a payment with the gateway.
        Returns:
            str: Checkout/Redirect URL or payment instructions.
        """
        pass

    @abstractmethod
    def verify_payment(self, reference):
        """
        Queries the gateway to verify a transaction.
        Returns:
            dict: Verification details with standard keys:
                  'verified': bool
                  'gateway_reference': str or None
                  'payment_method': str ('CARD', 'BANK_TRANSFER', etc.) or None
                  'raw_response': dict
        """
        pass

    @abstractmethod
    def validate_webhook(self, payload, signature):
        """
        Validates webhook signature.
        Returns:
            bool
        """
        pass

    @abstractmethod
    def refund_payment(self, reference, amount, reason):
        """
        Triggers a refund for the given payment reference.
        Returns:
            dict: Refund execution details with keys:
                  'success': bool
                  'refund_reference': str or None
                  'raw_response': dict
        """
        pass
