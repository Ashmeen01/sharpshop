from vendors.permissions import IsInventoryEnabled
import io
from decimal import Decimal
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from django.db.models import Sum, Count, Q
from django.utils import timezone
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from vendors.utils import get_vendor

from .models import Borrower, LoanTransaction, LoanRepayment
from customers.models import AccountType
from .serializers import BorrowerSerializer, LoanTransactionSerializer, LoanRepaymentSerializer
from .services import create_loan, add_loan_repayment

class BorrowerViewSet(viewsets.ModelViewSet):
    serializer_class = BorrowerSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if not vendor: return Borrower.objects.none()
        return Borrower.objects.filter(vendor=vendor)

    def perform_create(self, serializer):
        vendor = get_vendor(self.request.user)
        if not vendor:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({"error": "Only vendors can perform this action."})
        serializer.save(vendor=vendor)

class LoanTransactionViewSet(viewsets.ModelViewSet):
    serializer_class = LoanTransactionSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if not vendor: return LoanTransaction.objects.none()
        queryset = LoanTransaction.objects.filter(vendor=vendor)
        status_param = self.request.query_params.get('status')
        if status_param:
            queryset = queryset.filter(status=status_param)
        return queryset

    def create(self, request, *args, **kwargs):
        vendor = get_vendor(request.user)
        if not vendor:
            return Response({'error': 'Vendor profile required'}, status=status.HTTP_403_FORBIDDEN)
            
        try:
            borrower = get_object_or_404(Borrower, id=request.data.get('borrower'), vendor=vendor)
            account = get_object_or_404(AccountType, id=request.data.get('account_removed_from'), vendor=vendor)
            
            loan = create_loan(
                vendor=vendor,
                borrower=borrower,
                account_removed_from=account,
                amount_given=request.data.get('amount_given'),
                date_given=request.data.get('date_given'),
                due_date=request.data.get('due_date') or None,
                description=request.data.get('description', ''),
                user=request.user
            )
            serializer = self.get_serializer(loan)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def repay(self, request, pk=None):
        vendor = get_vendor(request.user)
        loan = self.get_object()
        
        try:
            account = get_object_or_404(AccountType, id=request.data.get('payment_method'), vendor=vendor)
            repayment = add_loan_repayment(
                loan=loan,
                amount_paid=request.data.get('amount_paid'),
                payment_method=account,
                notes=request.data.get('notes', ''),
                user=request.user
            )
            
            # Recalculate status if overdue
            if loan.remaining_balance > 0 and loan.due_date and loan.due_date < timezone.now().date():
                loan.status = 'overdue'
                loan.save(update_fields=['status'])

            return Response(LoanRepaymentSerializer(repayment).data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated, IsInventoryEnabled])
def loan_analytics(request):
    vendor = get_vendor(request.user)
    if not vendor:
        return Response({'error': 'Vendor required'}, status=403)
        
    loans = LoanTransaction.objects.filter(vendor=vendor)
    
    # Auto-update overdue status based on date
    today = timezone.now().date()
    loans.filter(status__in=['pending', 'partial'], due_date__lt=today).update(status='overdue')
    
    # Start of current month to reset values each month
    start_of_month = today.replace(day=1)
    loans_this_month = loans.filter(date_given__gte=start_of_month)
    
    total_loaned = loans_this_month.aggregate(Sum('amount_given'))['amount_given__sum'] or 0
    
    # Repayments made within current month
    from .models import LoanRepayment
    repayments_this_month = LoanRepayment.objects.filter(
        loan_transaction__vendor=vendor,
        payment_date__date__gte=start_of_month
    )
    total_returned = repayments_this_month.aggregate(Sum('amount_paid'))['amount_paid__sum'] or 0
    
    pending_balance = loans_this_month.aggregate(Sum('remaining_balance'))['remaining_balance__sum'] or 0
    
    overdue_count = loans.filter(status='overdue').count()
    active_borrowers = loans_this_month.filter(~Q(status='completed')).values('borrower').distinct().count()
    
    return Response({
        'total_loaned': total_loaned,
        'total_returned': total_returned,
        'pending_balance': pending_balance,
        'overdue_count': overdue_count,
        'active_borrowers': active_borrowers
    })
