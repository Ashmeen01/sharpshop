from django.db import transaction, models
from django.utils import timezone
from .models import InventoryMovement, Batch

def reduce_stock_fifo(user, product, quantity, store_id=None, reference_id=None):
    """
    Deducts stock quantity from non-expired batches using FIFO logic.
    Logs movements and updates the cached product quantity.
    """
    with transaction.atomic():
        # Lock the product row for update to avoid race conditions
        product.__class__.objects.select_for_update().get(pk=product.pk)
        
        # Get active, non-expired batches sorted by expiry date
        active_batches = Batch.objects.filter(
            product=product,
            quantity_remaining__gt=0,
            expiry_date__gte=timezone.now().date()
        ).order_by('expiry_date').select_for_update()

        remaining_to_deduct = float(quantity)
        
        total_available = sum(float(b.quantity_remaining) for b in active_batches)
        if total_available < remaining_to_deduct:
             raise ValueError(f"Insufficient stock across all batches for {product.name}. Required: {remaining_to_deduct}, Available: {total_available}")

        for batch in active_batches:
            if remaining_to_deduct <= 0:
                break
                
            batch_qty = float(batch.quantity_remaining)
            deduction = min(batch_qty, remaining_to_deduct)
            
            batch.quantity_remaining -= deduction
            batch.save(update_fields=['quantity_remaining'])
            
            # Log the movement for this specific batch
            InventoryMovement.objects.create(
                product=product,
                batch=batch,
                vendor=product.vendor if hasattr(product, 'vendor') else None,
                movement_type='sale',
                quantity_out=deduction,
                reference_id=reference_id or '',
                created_by=user,
                notes=f"FIFO Sale deduction from batch {batch.batch_no}"
            )
            
            remaining_to_deduct -= deduction

        # Synchronize product level total quantity field
        total_remaining = Batch.objects.filter(product=product).aggregate(
            total=models.Sum('quantity_remaining')
        )['total'] or 0
        product.quantity = total_remaining
        product.save(update_fields=['quantity'])
        
def update_most_sold_daily(sale):
    """
    Updates the MostSoldItemDaily records for a confirmed sale.
    Supports both customers.Sale and inventory.ShopSale objects.
    """
    from .models import MostSoldItemDaily
    from suppliers.models import PurchaseItem
    from django.db.models import F
    from production.models import Production

    sale_date = sale.created_at.date()
    vendor = sale.vendor

    for item in sale.items.all():
        product = getattr(item, 'product_id', None) or getattr(item, 'product', None)
        if not product:
            continue
        
        # Robust vendor fallback
        item_vendor = vendor or getattr(product, 'vendor', None)
        if not item_vendor:
            continue

        qty = float(item.quantity)
        selling_price = float(getattr(item, 'unit_price', getattr(item, 'price', 0)))
        
        # Try to find the cost price from the most recent source (Purchase or Production)
        from production.models import Production
        
        last_purchase = PurchaseItem.objects.filter(product=product).order_by('-created_at').first()
        last_production = Production.objects.filter(product=product).order_by('-created_at').first()
        
        cost_price = 0
        
        # Compare timestamps to find the absolute latest cost basis
        if last_purchase and last_production:
            if last_purchase.created_at > last_production.created_at:
                cost_price = float(last_purchase.unit_cost)
            else:
                # Calculate unit cost from production (total cost / quantity)
                if last_production.quantity_produced > 0:
                    cost_price = float(last_production.total_cost / last_production.quantity_produced)
                else:
                    cost_price = 0
        elif last_purchase:
            cost_price = float(last_purchase.unit_cost)
        elif last_production:
            if last_production.quantity_produced > 0:
                cost_price = float(last_production.total_cost / last_production.quantity_produced)
            else:
                cost_price = 0
        
        total_selling = qty * selling_price
        
        # Prorate sale discount to this item
        item_discount = 0
        total_sale_amount = float(getattr(sale, 'total_amount', 0))
        if total_sale_amount > 0:
            discount_ratio = total_selling / total_sale_amount
            item_discount = discount_ratio * float(getattr(sale, 'discount', 0) or 0)
        
        total_cost = qty * cost_price

        # Update or create daily record
        obj, created = MostSoldItemDaily.objects.get_or_create(
            product=product,
            sale_date=sale_date,
            defaults={
                'vendor': item_vendor,
                'quantity_sold': qty,
                'total_cost_price': total_cost,
                'total_selling_price': total_selling,
                'total_discount': item_discount,
                'last_sale': sale.created_at,
            }
        )

        if not created:
            obj.quantity_sold = F('quantity_sold') + qty
            obj.total_cost_price = F('total_cost_price') + total_cost
            obj.total_selling_price = F('total_selling_price') + total_selling
            obj.total_discount = F('total_discount') + item_discount
            obj.last_sale = sale.created_at
            obj.save()
            # Note: total_margin is recalculated in the save() method override


def adjust_stock_batch(user, product, new_total_quantity, reference_id=None, note=None):
    """
    Adjusts total product stock to a new value by updating batches.
    If decrease: reduces from batches using FIFO.
    If increase: adds to the most recent non-expired batch.
    """
    with transaction.atomic():
        # Lock product
        product.__class__.objects.select_for_update().get(pk=product.pk)
        
        current_total = float(product.quantity)
        target_total = float(new_total_quantity)
        diff = target_total - current_total
        
        if diff == 0:
            return
            
        if diff < 0:
            # Decrease stock
            reduce_stock_fifo(user, product, abs(diff), reference_id=reference_id)
        else:
            # Increase stock
            # Find latest non-expired batch to add to
            latest_batch = Batch.objects.filter(
                product=product,
                expiry_date__gte=timezone.now().date()
            ).order_by('-created_at').first()
            
            if not latest_batch:
                # Create a default adjustment batch if no valid batch exists
                expiry_date = timezone.now().date() + timezone.timedelta(days=365)
                latest_batch = Batch.objects.create(
                    product=product,
                    batch_no=f"ADJ-{timezone.now().strftime('%Y%m%d%H%M%S')}",
                    quantity_produced=int(diff),
                    quantity_remaining=int(diff),
                    production_date=timezone.now().date(),
                    expiry_date=expiry_date,
                    batch_type='purchase'
                )
            else:
                latest_batch.quantity_remaining += int(diff)
                latest_batch.quantity_produced += int(diff)
                latest_batch.save(update_fields=['quantity_remaining', 'quantity_produced'])
                
            # Log movement
            InventoryMovement.objects.create(
                product=product,
                batch=latest_batch,
                vendor=product.vendor if hasattr(product, 'vendor') else None,
                movement_type='adjustment',
                quantity_in=diff,
                reference_id=reference_id or '',
                created_by=user,
                notes=note or f"Manual adjustment increase (+{diff})"
            )
            
            # Sync product total
            total_remaining = Batch.objects.filter(product=product).aggregate(
                total=models.Sum('quantity_remaining')
            )['total'] or 0
            product.quantity = total_remaining
            product.save(update_fields=['quantity'])
