import logging
from .base import PaymentGateway

logger = logging.getLogger(__name__)

class ManualGateway(PaymentGateway):
    def initialize_payment(self, reference, amount, email, callback_url, metadata=None):
        logger.info(f"[Manual Payment] Initialized payment {reference} for {amount}")
        # Return standard manual instructions or checkout reference screen redirect
        return f"http://localhost:5173/payment/verify/{reference}?provider=manual"

    def verify_payment(self, reference):
        # Verification for manual bank transfers is updated via the master admin dashboard.
        # Calling verify_payment directly on it defaults to pending verification status, unless mock mode is active.
        logger.info(f"[Manual Payment] Verification queried for: {reference}")
        return {
            'verified': False,
            'gateway_reference': None,
            'payment_method': 'BANK_TRANSFER',
            'raw_response': {'status': 'pending', 'message': 'Awaiting admin confirmation'}
        }

    def validate_webhook(self, payload, signature):
        # Manual bank transfers do not support automated webhook notifications
        return False

    def refund_payment(self, reference, amount, reason):
        logger.info(f"[Manual Payment] Processing manual refund of {amount} for {reference}")
        return {
            'success': True,
            'refund_reference': f"REF_MANUAL_{reference}",
            'raw_response': {'status': 'SUCCESS', 'message': 'Manual refund recorded'}
        }
