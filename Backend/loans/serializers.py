from rest_framework import serializers
from .models import Borrower, LoanTransaction, LoanRepayment

class BorrowerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Borrower
        fields = '__all__'
        read_only_fields = ['vendor', 'created_at']

class LoanRepaymentSerializer(serializers.ModelSerializer):
    payment_method_name = serializers.CharField(source='payment_method.name', read_only=True)
    received_by_name = serializers.SerializerMethodField()

    class Meta:
        model = LoanRepayment
        fields = '__all__'
        read_only_fields = ['loan_transaction', 'received_by', 'payment_date', 'created_at']
        
    def get_received_by_name(self, obj):
        if obj.received_by:
            return getattr(obj.received_by, 'full_name', '') or obj.received_by.email
        return "System"

class LoanTransactionSerializer(serializers.ModelSerializer):
    borrower_details = BorrowerSerializer(source='borrower', read_only=True)
    account_name = serializers.CharField(source='account_removed_from.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    approved_by_name = serializers.SerializerMethodField()
    repayments = LoanRepaymentSerializer(many=True, read_only=True)

    class Meta:
        model = LoanTransaction
        fields = '__all__'
        read_only_fields = ['vendor', 'transaction_reference', 'amount_returned', 'remaining_balance', 'status', 'created_by', 'created_at', 'updated_at']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return getattr(obj.created_by, 'full_name', '') or obj.created_by.email
        return "System"
        
    def get_approved_by_name(self, obj):
        if obj.approved_by:
            return getattr(obj.approved_by, 'full_name', '') or obj.approved_by.email
        return None
