from django.db import transaction
from decimal import Decimal

def add_customer_ledger_entry(
    customer_id: int,
    transaction_type: str,
    inflow: float = 0,
    outflow: float = 0,
    reference_id: int = None,
    description: str = ""
):
    from customers.models import Customer, CustomerLedger
    customer = Customer.objects.get(id=customer_id)

    # Get last balance efficiently using index
    last_entry = (
        CustomerLedger.objects
        .filter(customer_id=customer_id)
        .order_by("-id")
        .only("balance_after")
        .first()
    )

    previous_balance = last_entry.balance_after if last_entry else 0

    # Calculate new balance
    new_balance = previous_balance + Decimal(str(inflow)) - Decimal(str(outflow))

    # Insert new ledger entry (atomic to avoid race conditions)
    with transaction.atomic():
        entry = CustomerLedger.objects.create(
            customer_id=customer_id,
            transaction_type=transaction_type,
            reference_id=reference_id,
            inflow=inflow,
            outflow=outflow,
            balance_after=new_balance,
            description=description,
        )

    return entry
