from django.db import transaction
from .models import Production, ProductionExpense
from inventory.models import Batch, InventoryMovement
from products.models import Product
from django.utils import timezone

def create_production_run(vendor, user, product_id, quantity, production_cost, expected_selling_price, other_expenses=0, notes='', expenses_list=None):
    """
    Service to handle production completion:
    1. Create Production record.
    2. Create ProductionExpense records if any.
    3. Create a Batch (prefix PROB-).
    4. Create InventoryMovement (production).
    5. Update Product total quantity.
    """
    product = Product.objects.get(id=product_id, vendor=vendor)
    
    with transaction.atomic():
        # 1. Create Production record
        production = Production.objects.create(
            vendor=vendor,
            product=product,
            quantity_produced=quantity,
            production_cost=production_cost,
            other_expenses=other_expenses,
            expected_selling_price=expected_selling_price,
            production_date=timezone.now().date(),
            created_by=user,
            notes=notes
        )
        
        # 2. Create ProductionExpense records
        if expenses_list:
            for exp in expenses_list:
                ProductionExpense.objects.create(
                    production=production,
                    name=exp.get('name'),
                    amount=exp.get('amount')
                )
        
        # 3. Create Batch (PROB-)
        batch_no = Batch.generate_next_batch_no('production')
        batch = Batch.objects.create(
            product=product,
            batch_no=batch_no,
            batch_type='production',
            production_run=production,
            quantity_produced=quantity,
            quantity_remaining=quantity,
            production_date=timezone.now().date(),
            expiry_date=timezone.now().date() + timezone.timedelta(days=365) # Default 1 year
        )
        
        # 4. Create InventoryMovement
        InventoryMovement.objects.create(
            product=product,
            batch=batch,
            vendor=vendor,
            movement_type='production',
            quantity_in=quantity,
            quantity_out=0,
            reference_id=f"PROD-{production.id}",
            notes=f"Production Run - {notes}",
            created_by=user
        )
        
        # 5. Update Product quantity
        product.quantity = (product.quantity or 0) + quantity
        product.save(update_fields=['quantity'])
        
        return production
