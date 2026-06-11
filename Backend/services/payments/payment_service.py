import logging
from .opay import OPayGateway
from .monnify import MonnifyGateway
from .manual import ManualGateway

logger = logging.getLogger(__name__)


class PaymentService:
    """
    Central routing factory for all payment gateway operations.
    Supported gateways: OPAY, MONNIFY, MANUAL.
    Business logic must never call gateway APIs directly — always go through this service.
    """

    SUPPORTED_GATEWAYS = ['OPAY', 'MONNIFY', 'MANUAL']

    @staticmethod
    def get_gateway(gateway_name):
        """
        Resolves gateway name string to the appropriate gateway class instance.
        """
        name = str(gateway_name).upper().strip()
        if name == 'OPAY':
            return OPayGateway()
        elif name == 'MONNIFY':
            return MonnifyGateway()
        elif name == 'MANUAL':
            return ManualGateway()
        else:
            raise ValueError(
                f"Unsupported payment gateway: '{gateway_name}'. "
                f"Supported gateways are: {PaymentService.SUPPORTED_GATEWAYS}"
            )

    @classmethod
    def initialize_payment(cls, gateway_name, reference, amount, email, callback_url, metadata=None):
        """
        Initializes a transaction with the given gateway.
        Returns: checkout URL string (redirect the customer to this URL).
        """
        logger.info(f"[PaymentService] Initializing {gateway_name} payment | Ref: {reference} | Amount: {amount}")
        gateway = cls.get_gateway(gateway_name)
        return gateway.initialize_payment(reference, amount, email, callback_url, metadata)

    @classmethod
    def verify_payment(cls, gateway_name, reference):
        """
        Queries the gateway to verify a transaction.
        Returns: dict with 'verified', 'gateway_reference', 'payment_method', 'raw_response'.
        """
        logger.info(f"[PaymentService] Verifying {gateway_name} payment | Ref: {reference}")
        gateway = cls.get_gateway(gateway_name)
        return gateway.verify_payment(reference)

    @classmethod
    def validate_webhook(cls, gateway_name, payload, signature):
        """
        Validates a webhook signature from the given gateway.
        Returns: bool — True if valid, False otherwise.
        """
        logger.info(f"[PaymentService] Validating webhook signature from {gateway_name}")
        gateway = cls.get_gateway(gateway_name)
        return gateway.validate_webhook(payload, signature)

    @classmethod
    def refund_payment(cls, gateway_name, reference, amount, reason):
        """
        Initiates a refund for the given payment reference.
        Returns: dict with 'success', 'refund_reference', 'raw_response'.
        """
        logger.info(f"[PaymentService] Refunding {gateway_name} payment | Ref: {reference} | Amount: {amount}")
        gateway = cls.get_gateway(gateway_name)
        return gateway.refund_payment(reference, amount, reason)
