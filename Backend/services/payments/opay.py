import requests
import logging
import hmac
import hashlib
import json
from django.conf import settings
from .base import PaymentGateway

logger = logging.getLogger(__name__)

class OPayGateway(PaymentGateway):
    def __init__(self):
        self.merchant_id = getattr(settings, 'OPAY_MERCHANT_ID', '')
        self.public_key = getattr(settings, 'OPAY_PUBLIC_KEY', '')
        self.secret_key = getattr(settings, 'OPAY_SECRET_KEY', '')
        self.base_url = getattr(settings, 'OPAY_BASE_URL', 'https://sandboxapi.opaycheckout.com')
        self.is_sandbox = not self.secret_key or self.secret_key == 'placeholder' or getattr(settings, 'DEBUG', False)

    def initialize_payment(self, reference, amount, email, callback_url, metadata=None):
        if self.is_sandbox:
            logger.info(f"[OPay Sandbox] Initialized payment {reference} for {amount}")
            return f"http://localhost:5173/payment/verify/{reference}?mock=true"

        endpoint = f"{self.base_url}/api/v1/international/cashier/create"
        headers = {
            "Authorization": f"Bearer {self.public_key}",
            "MerchantId": self.merchant_id,
            "Content-Type": "application/json"
        }
        amount_kobo = int(float(amount) * 100)
        payload = {
            "amount": {
                "currency": "NGN",
                "value": str(amount_kobo)
            },
            "callbackUrl": callback_url,
            "cancelUrl": callback_url,
            "returnUrl": callback_url,
            "reference": reference,
            "subject": f"Payment for {reference}",
            "description": f"Payment for {reference}",
            "userInfo": {
                "userEmail": email,
                "userId": email.split('@')[0]
            }
        }
        
        try:
            response = requests.post(endpoint, json=payload, headers=headers, timeout=10)
            response_data = response.json()
            if response.status_code == 200 and response_data.get('code') == '00000':
                return response_data['data']['cashierUrl']
            raise Exception(response_data.get('message', 'OPay cashier creation failed.'))
        except Exception as e:
            logger.error(f"OPay initialize_payment failed: {str(e)}")
            raise e

    def verify_payment(self, reference):
        if self.is_sandbox:
            logger.info(f"[OPay Sandbox] Verifying reference: {reference}")
            return {
                'verified': True,
                'gateway_reference': f"OPAY_MOCK_{reference}",
                'payment_method': 'CARD',
                'raw_response': {'status': 'SUCCESS', 'message': 'Simulated paid'}
            }

        endpoint = f"{self.base_url}/api/v1/international/cashier/status"
        headers = {
            "Authorization": f"Bearer {self.public_key}",
            "MerchantId": self.merchant_id,
            "Content-Type": "application/json"
        }
        payload = {
            "reference": reference
        }
        
        try:
            response = requests.post(endpoint, json=payload, headers=headers, timeout=10)
            data = response.json()
            if response.status_code == 200 and data.get('code') == '00000':
                body = data.get('data', {})
                status_str = body.get('status') # e.g. 'SUCCESS'
                return {
                    'verified': status_str == 'SUCCESS',
                    'gateway_reference': body.get('orderNo'),
                    'payment_method': 'CARD', # Default to CARD for OPay Cashier
                    'raw_response': data
                }
        except Exception as e:
            logger.error(f"OPay transaction status check failed: {str(e)}")
            
        return {'verified': False, 'gateway_reference': None, 'payment_method': None, 'raw_response': {}}

    def validate_webhook(self, payload, signature):
        if self.is_sandbox:
            return True
            
        if not signature:
            return False
            
        try:
            payload_bytes = json.dumps(payload, separators=(',', ':')).encode('utf-8')
            hash_obj = hmac.new(
                self.secret_key.encode('utf-8'),
                msg=payload_bytes,
                digestmod=hashlib.sha512
            )
            return hash_obj.hexdigest() == signature
        except Exception as e:
            logger.error(f"Error validating OPay webhook signature: {str(e)}")
        return False

    def refund_payment(self, reference, amount, reason):
        if self.is_sandbox:
            logger.info(f"[OPay Sandbox] Refunding {amount} for {reference}")
            return {
                'success': True,
                'refund_reference': f"REF_OPAY_{reference}",
                'raw_response': {'status': 'SUCCESS', 'message': 'Simulated refund success'}
            }

        endpoint = f"{self.base_url}/api/v1/international/refund"
        headers = {
            "Authorization": f"Bearer {self.public_key}",
            "MerchantId": self.merchant_id,
            "Content-Type": "application/json"
        }
        amount_kobo = int(float(amount) * 100)
        payload = {
            "reference": f"REF-{reference}",
            "originalReference": reference,
            "amount": {
                "currency": "NGN",
                "value": str(amount_kobo)
            },
            "reason": reason
        }
        
        try:
            response = requests.post(endpoint, json=payload, headers=headers, timeout=10)
            data = response.json()
            if response.status_code == 200 and data.get('code') == '00000':
                return {
                    'success': True,
                    'refund_reference': data.get('data', {}).get('refundOrderId'),
                    'raw_response': data
                }
            logger.error(f"OPay Gateway rejected refund: {data}")
        except Exception as e:
            logger.error(f"OPay refund API call failed: {str(e)}")
            
        return {'success': False, 'refund_reference': None, 'raw_response': {}}
