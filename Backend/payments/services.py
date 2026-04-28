import requests
import json
import hashlib
import hmac
from django.conf import settings

import base64

class MonnifyService:
    def __init__(self):
        self.api_key = getattr(settings, 'MONNIFY_API_KEY', '')
        self.secret_key = getattr(settings, 'MONNIFY_SECRET_KEY', '')
        self.contract_code = getattr(settings, 'MONNIFY_CONTRACT_CODE', '')
        self.base_url = getattr(settings, 'MONNIFY_BASE_URL', 'https://sandbox.monnify.com')

    def _get_access_token(self):
        """
        Gets access token from Monnify
        """
        endpoint = f"{self.base_url}/api/v1/auth/login"
        auth_string = f"{self.api_key}:{self.secret_key}"
        encoded_auth = base64.b64encode(auth_string.encode()).decode()
        
        headers = {
            "Authorization": f"Basic {encoded_auth}",
        }
        
        try:
            response = requests.post(endpoint, headers=headers)
            data = response.json()
            if response.status_code == 200 and data.get('requestSuccessful'):
                return data['responseBody']['accessToken']
            return None
        except Exception as e:
            print(f"Monnify Auth Failed: {e}")
            return None

    def initiate_payment(self, amount, email, reference, callback_url, metadata=None):
        """
        Initiates a payment with Monnify
        """
        token = self._get_access_token()
        if not token:
            return None

        endpoint = f"{self.base_url}/api/v1/merchant/transactions/init"
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "amount": float(amount),
            "customerName": email.split('@')[0], # Fallback name
            "customerEmail": email,
            "paymentReference": reference,
            "paymentDescription": f"Payment for {reference}",
            "currencyCode": "NGN",
            "contractCode": self.contract_code,
            "redirectUrl": callback_url,
            "metadata": metadata or {}
        }
        
        try:
            response = requests.post(endpoint, json=payload, headers=headers)
            response_data = response.json()
            
            if response.status_code == 200 and response_data.get('requestSuccessful'):
                return response_data['responseBody']['checkoutUrl']
            else:
                print(f"Monnify Error: {response_data}")
                return None
        except Exception as e:
            print(f"Monnify Request Failed: {e}")
            return None

    def verify_payment(self, reference):
        """
        Verifies a payment reference
        """
        token = self._get_access_token()
        if not token:
            return None

        endpoint = f"{self.base_url}/api/v1/merchant/transactions/queryDetails?paymentReference={reference}"
        headers = {
            "Authorization": f"Bearer {token}",
        }
        
        try:
            response = requests.get(endpoint, headers=headers)
            return response.json()
        except Exception as e:
            print(f"Monnify Verification Failed: {e}")
            return None

    def validate_webhook(self, request_data, signature_header):
        """
        Validates the webhook signature from Monnify
        """
        if not signature_header:
            return False
            
        # Monnify webhook validation uses SHA512 hash of client secret and request body
        hash_obj = hmac.new(
            self.secret_key.encode('utf-8'),
            msg=json.dumps(request_data, separators=(',', ':')).encode('utf-8'),
            digestmod=hashlib.sha512
        )
        
        computed_signature = hash_obj.hexdigest()
        return computed_signature == signature_header
