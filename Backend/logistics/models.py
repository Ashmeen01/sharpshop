from django.db import models

class LogisticsOrder(models.Model):
    sale = models.ForeignKey('customers.Sale', on_delete=models.deletion.CASCADE, related_name='logistics_orders')
    status = models.CharField(max_length=20, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Logistics for {self.sale.invoice_no}"
