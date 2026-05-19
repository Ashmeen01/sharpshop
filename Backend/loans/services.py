from decimal import Decimal
from django.db import transaction
from django.core.exceptions import ValidationError
from .models import LoanTransaction, LoanRepayment

from customers.id_generators import generate_next_code

def generate_transaction_ref(vendor):
    return generate_next_code('LOAN', LoanTransaction, 'transaction_reference')

@transaction.atomic
def create_loan(vendor, borrower, account_removed_from, amount_given, date_given, due_date, description, user):
    amount = Decimal(str(amount_given))
    if amount <= 0:
        raise ValidationError("Loan amount must be greater than zero.")
        
    ref = generate_transaction_ref(vendor)
    
    loan = LoanTransaction.objects.create(
        vendor=vendor,
        borrower=borrower,
        account_removed_from=account_removed_from,
        transaction_reference=ref,
        amount_given=amount,
        amount_returned=Decimal('0.00'),
        remaining_balance=amount,
        description=description,
        status='pending',
        created_by=user,
        date_given=date_given,
        due_date=due_date
    )
    return loan

@transaction.atomic
def add_loan_repayment(loan, amount_paid, payment_method, notes, user):
    amount = Decimal(str(amount_paid))
    if amount <= 0:
        raise ValidationError("Repayment amount must be greater than zero.")
        
    if amount > loan.remaining_balance:
        raise ValidationError("Repayment amount cannot exceed the remaining balance.")
        
    repayment = LoanRepayment.objects.create(
        loan_transaction=loan,
        amount_paid=amount,
        payment_method=payment_method,
        received_by=user,
        notes=notes
    )
    
    loan.amount_returned += amount
    loan.remaining_balance -= amount
    
    if loan.remaining_balance == 0:
        loan.status = 'completed'
    elif loan.amount_returned > 0:
        loan.status = 'partial'
        
    loan.save(update_fields=['amount_returned', 'remaining_balance', 'status'])
    return repayment
