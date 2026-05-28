from django.db import models
from django.conf import settings
from inventory.models import Item
from vendors.models import Vendor
from decimal import Decimal

class Production(models.Model):
    """Tracks a single production run for an item with costing and profit analysis."""
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name='production_runs')
    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name='production_runs', null=True, blank=True)
    quantity_produced = models.PositiveIntegerField()
    production_cost = models.DecimalField(max_digits=14, decimal_places=2, help_text="Direct cost of production")
    other_expenses = models.DecimalField(max_digits=14, decimal_places=2, default=0, help_text="Indirect costs like labor, transport")
    expected_selling_price = models.DecimalField(max_digits=14, decimal_places=2, help_text="Estimated selling price per unit")
    
    production_date = models.DateField(db_index=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['-production_date', '-created_at']

    @property
    def total_cost(self):
        return self.production_cost + self.other_expenses

    @property
    def total_expected_revenue(self):
        return Decimal(str(self.quantity_produced)) * self.expected_selling_price

    @property
    def profit_estimate(self):
        return self.total_expected_revenue - self.total_cost

    def __str__(self):
        return f"PROD-{self.id} | {self.item.name} ({self.quantity_produced})"

class ProductionExpense(models.Model):
    """Individual expense items for a production run."""
    production = models.ForeignKey(Production, on_delete=models.CASCADE, related_name='expenses')
    name = models.CharField(max_length=255, help_text="e.g. Labor, Transport, Packaging")
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name}: {self.amount} for {self.production}"
