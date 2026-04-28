from django.db import transaction
from decimal import Decimal

def add_customer_ledger_entry(customer_id, transaction_type, inflow=0, outflow=0, reference_id=None, description=""):
    from .models import Customer, CustomerLedger
    
    with transaction.atomic():
        customer = Customer.objects.select_for_update().get(id=customer_id)
        
        # Calculate balance after
        # inflow = money coming from customer (reduces debt)
        # outflow = money going to customer (increases debt / invoice)
        # Assuming balance logic: balance = outflow - inflow (debt)
        
        # Get last balance
        last_entry = CustomerLedger.objects.filter(customer=customer).order_by('-id').first()
        current_balance = last_entry.balance_after if last_entry else Decimal('0.00')
        
        new_balance = current_balance + Decimal(str(outflow)) - Decimal(str(inflow))
        
        ledger_entry = CustomerLedger.objects.create(
            customer=customer,
            transaction_type=transaction_type,
            reference_id=reference_id,
            inflow=inflow,
            outflow=outflow,
            balance_after=new_balance,
            description=description
        )
        
        return ledger_entry
