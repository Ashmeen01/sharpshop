import base64
import requests
import logging
import hmac
import hashlib
import json
from django.conf import settings
from .base import PaymentGateway

logger = logging.getLogger(__name__)

class MonnifyGateway(PaymentGateway):
    def __init__(self):
        self.api_key = getattr(settings, 'MONNIFY_API_KEY', '')
        self.secret_key = getattr(settings, 'MONNIFY_SECRET_KEY', '')
        self.contract_code = getattr(settings, 'MONNIFY_CONTRACT_CODE', '')
        self.base_url = getattr(settings, 'MONNIFY_BASE_URL', 'https://sandbox.monnify.com')
        # Check if we should use sandbox fallback
        self.is_sandbox = not self.api_key or self.api_key == 'placeholder' or getattr(settings, 'DEBUG', False)

    def _get_access_token(self):
        if self.is_sandbox:
            return "mock_token"
        
        endpoint = f"{self.base_url}/api/v1/auth/login"
        auth_string = f"{self.api_key}:{self.secret_key}"
        encoded_auth = base64.b64encode(auth_string.encode()).decode()
        headers = {
            "Authorization": f"Basic {encoded_auth}",
        }
        try:
            response = requests.post(endpoint, headers=headers, timeout=10)
            data = response.json()
            if response.status_code == 200 and data.get('requestSuccessful'):
                return data['responseBody']['accessToken']
        except Exception as e:
            logger.error(f"Monnify token retrieval failed: {str(e)}")
        return None

    def initialize_payment(self, reference, amount, email, callback_url, metadata=None):
        if self.is_sandbox:
            logger.info(f"[Monnify Sandbox] Initialized payment {reference} for {amount}")
            # Return a mock payment cashier redirect URL pointing back to verification screen
            return f"http://localhost:8080/payment/verify/{reference}?mock=true"

        token = self._get_access_token()
        if not token:
            raise Exception("Failed to retrieve access token from Monnify.")

        endpoint = f"{self.base_url}/api/v1/merchant/transactions/init"
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        payload = {
            "amount": float(amount),
            "customerName": email.split('@')[0],
            "customerEmail": email,
            "paymentReference": reference,
            "paymentDescription": f"Payment for {reference}",
            "currencyCode": "NGN",
            "contractCode": self.contract_code,
            "redirectUrl": callback_url,
            "metadata": metadata or {}
        }
        
        try:
            response = requests.post(endpoint, json=payload, headers=headers, timeout=10)
            response_data = response.json()
            if response.status_code == 200 and response_data.get('requestSuccessful'):
                return response_data['responseBody']['checkoutUrl']
            raise Exception(response_data.get('responseMessage', 'Monnify payment initialization failed.'))
        except Exception as e:
            logger.error(f"Monnify initialize_payment failed: {str(e)}")
            raise e

    def verify_payment(self, reference):
        if self.is_sandbox:
            logger.info(f"[Monnify Sandbox] Verifying reference: {reference}")
            return {
                'verified': True,
                'gateway_reference': f"MNFY_MOCK_{reference}",
                'payment_method': 'CARD',
                'raw_response': {'status': 'PAID', 'message': 'Simulated paid'}
            }

        token = self._get_access_token()
        if not token:
            return {'verified': False, 'gateway_reference': None, 'payment_method': None, 'raw_response': {}}

        endpoint = f"{self.base_url}/api/v1/merchant/transactions/queryDetails?paymentReference={reference}"
        headers = {
            "Authorization": f"Bearer {token}",
        }
        
        try:
            response = requests.get(endpoint, headers=headers, timeout=10)
            data = response.json()
            if response.status_code == 200 and data.get('requestSuccessful'):
                body = data.get('responseBody', {})
                payment_status = body.get('paymentStatus')
                payment_source = body.get('paymentMethod', 'CARD')
                # Map method to standard choices
                method_map = {'CARD': 'CARD', 'ACCOUNT_TRANSFER': 'BANK_TRANSFER', 'USSD': 'USSD'}
                method = method_map.get(payment_source, 'CARD')
                
                return {
                    'verified': payment_status == 'PAID',
                    'gateway_reference': body.get('transactionReference'),
                    'payment_method': method,
                    'raw_response': data
                }
        except Exception as e:
            logger.error(f"Monnify verification request failed: {str(e)}")
            
        return {'verified': False, 'gateway_reference': None, 'payment_method': None, 'raw_response': {}}

    def validate_webhook(self, payload, signature):
        if self.is_sandbox:
            return True
            
        if not signature:
            return False
            
        try:
            hash_obj = hmac.new(
                self.secret_key.encode('utf-8'),
                msg=json.dumps(payload, separators=(',', ':')).encode('utf-8'),
                digestmod=hashlib.sha512
            )
            return hash_obj.hexdigest() == signature
        except Exception as e:
            logger.error(f"Error validating Monnify webhook signature: {str(e)}")
        return False

    def refund_payment(self, reference, amount, reason):
        if self.is_sandbox:
            logger.info(f"[Monnify Sandbox] Refunding {amount} for {reference}")
            return {
                'success': True,
                'refund_reference': f"REF_MNFY_{reference}",
                'raw_response': {'status': 'SUCCESS', 'message': 'Simulated refund success'}
            }

        token = self._get_access_token()
        if not token:
            return {'success': False, 'refund_reference': None, 'raw_response': {}}

        endpoint = f"{self.base_url}/api/v1/refunds/initiate"
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        payload = {
            "transactionReference": reference,
            "refundAmount": float(amount),
            "refundReason": reason,
            "refundReference": f"REF-{reference}"
        }
        
        try:
            response = requests.post(endpoint, json=payload, headers=headers, timeout=10)
            data = response.json()
            if response.status_code in (200, 201) and data.get('requestSuccessful'):
                return {
                    'success': True,
                    'refund_reference': data.get('responseBody', {}).get('refundReference'),
                    'raw_response': data
                }
            logger.error(f"Monnify Gateway rejected refund: {data}")
        except Exception as e:
            logger.error(f"Monnify refund API call failed: {str(e)}")
            
        return {'success': False, 'refund_reference': None, 'raw_response': {}}
