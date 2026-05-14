from django.db.models import Sum, F, ExpressionWrapper, DecimalField, Count
from .selectors import (
    get_sales_data, get_production_data, get_purchase_data, 
    get_top_selling_products, get_low_stock_products, get_expired_batches
)
from decimal import Decimal
from inventory.models import ShopSale, ShopSaleItem, InventoryMovement, Batch, MostSoldItemDaily
from production.models import Production, ProductionExpense
from expenses.models import Expense
from suppliers.models import Purchase, Supplier
from products.models import Product
from django.db.models.functions import TruncDate, TruncMonth

class BaseReportService:
    def __init__(self, vendor, start_date, end_date):
        self.vendor = vendor
        self.start_date = start_date
        self.end_date = end_date

class RevenueReportService(BaseReportService):
    def get_report(self):
        daily_analytics = MostSoldItemDaily.objects.filter(
            vendor=self.vendor,
            sale_date__range=(self.start_date.date(), self.end_date.date())
        )
        
        total_revenue = daily_analytics.aggregate(total=Sum('total_selling_price'))['total'] or Decimal('0.00')
        
        # Daily breakdown for charts
        daily_revenue = daily_analytics.values(
            date=F('sale_date')
        ).annotate(
            revenue=Sum('total_selling_price')
        ).order_by('date')
        
        from orders.models import Order
        shop_sales = get_sales_data(self.vendor, self.start_date, self.end_date)
        marketplace_orders = Order.objects.filter(
            vendor=self.vendor,
            created_at__range=(self.start_date, self.end_date)
        ).exclude(status__in=['Cancelled', 'Rejected'])
        
        combined_sales = []
        for s in shop_sales.order_by('-created_at')[:50]:
            combined_sales.append({
                'id': f"SHOP-{s.id}",
                'customer_name': s.customer_name or 'Walk-in',
                'total_amount': s.total_amount,
                'payment_method': s.payment_method.upper(),
                'created_at': s.created_at
            })
            
        for o in marketplace_orders.order_by('-created_at')[:50]:
            combined_sales.append({
                'id': f"MKT-{o.id}",
                'customer_name': o.full_name,
                'total_amount': o.total_amount,
                'payment_method': 'MARKETPLACE',
                'created_at': o.created_at
            })
            
        # Sort combined list by created_at
        combined_sales.sort(key=lambda x: x['created_at'], reverse=True)
        
        return {
            'total_revenue': total_revenue,
            'chart_data': list(daily_revenue),
            'count': shop_sales.count() + marketplace_orders.count(),
            'sales_list': combined_sales[:50]
        }

class ProfitReportService(BaseReportService):
    def get_report(self):
        # Calculate gross profit and revenue from MostSoldItemDaily (margins)
        daily_analytics = MostSoldItemDaily.objects.filter(
            vendor=self.vendor,
            sale_date__range=(self.start_date.date(), self.end_date.date())
        )
        
        profit_agg = daily_analytics.aggregate(
            total_revenue=Sum('total_selling_price'),
            total_margin=Sum('total_margin'),
            total_cost=Sum('total_cost_price')
        )
        
        total_revenue = profit_agg['total_revenue'] or Decimal('0.00')
        gross_profit = profit_agg['total_margin'] or Decimal('0.00')
        total_cost = profit_agg['total_cost'] or Decimal('0.00')
        
        # Also get sales for list (we still need this for the table below)
        sales = get_sales_data(self.vendor, self.start_date, self.end_date)
        
        # Expenses (Reverted to only General Operating Expenses as requested)
        total_expenses = Expense.objects.filter(
            vendor=self.vendor,
            expense_date__range=(self.start_date.date(), self.end_date.date())
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
        
        net_profit = gross_profit - total_expenses
        
        margin_pct = (net_profit / total_revenue * 100) if total_revenue > 0 else 0
        
        # Monthly profit for bar chart
        monthly_profit = sales.annotate(
            month=TruncMonth('created_at')
        ).values('month').annotate(
            revenue=Sum('total_amount')
        ).order_by('month')
        
        # Expense distribution chart
        expense_distribution = Expense.objects.filter(
            vendor=self.vendor,
            expense_date__range=(self.start_date.date(), self.end_date.date())
        ).values(
            name=F('category__name')
        ).annotate(
            value=Sum('amount')
        ).order_by('-value')

        # Detailed Product Margins Table
        product_margins = daily_analytics.values(
            'product__name'
        ).annotate(
            qty=Sum('quantity_sold'),
            revenue=Sum('total_selling_price'),
            cost=Sum('total_cost_price'),
            margin=Sum('total_margin')
        ).order_by('-margin')

        # Detailed Expense List
        expense_list = Expense.objects.filter(
            vendor=self.vendor,
            expense_date__range=(self.start_date.date(), self.end_date.date())
        ).values('description', 'category__name', 'amount', 'expense_date').order_by('-expense_date')

        # Calculate procurement vs manufacturing costs
        procurement_cost = SupplierAnalyticsService(self.vendor, self.start_date, self.end_date).get_report()['total_purchase_amount']
        
        # Production cost is Total Cost (production_cost + other_expenses)
        production_cost = Production.objects.filter(
            vendor=self.vendor,
            production_date__range=(self.start_date.date(), self.end_date.date())
        ).aggregate(total=Sum(F('production_cost') + F('other_expenses')))['total'] or Decimal('0.00')

        # Financial Health Distribution Chart Data
        financial_distribution = [
            {'name': 'Procurement', 'value': procurement_cost},
            {'name': 'Production', 'value': production_cost},
            {'name': 'Operations', 'value': total_expenses}
        ]

        return {
            'revenue': total_revenue,
            'cost': total_cost,
            'expenses': total_expenses,
            'gross_profit': gross_profit,
            'net_profit': net_profit,
            'margin_percentage': margin_pct,
            'monthly_chart': list(monthly_profit),
            'expense_chart': list(expense_distribution),
            'product_margins': list(product_margins)[:50],
            'expense_list': list(expense_list)[:50],
            'financial_distribution': financial_distribution
        }

class InventoryAnalyticsService(BaseReportService):
    def get_report(self):
        low_stock = get_low_stock_products(self.vendor)
        expired = get_expired_batches(self.vendor)
        
        # Detailed stock status for table
        stock_status = Product.objects.filter(vendor=self.vendor).values(
            'name', 'quantity', 'reorder_level'
        ).order_by('quantity')

        return {
            'low_stock_count': low_stock.count(),
            'expired_batches_count': expired.count(),
            'top_selling': list(get_top_selling_products(self.vendor, self.start_date, self.end_date)),
            'stock_status': list(stock_status)
        }

class SupplierAnalyticsService(BaseReportService):
    def get_report(self):
        purchases = get_purchase_data(self.vendor, self.start_date, self.end_date)
        total_purchases = purchases.aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')
        
        # Top suppliers
        top_suppliers = purchases.values(
            'supplier__business_name', 'supplier_id'
        ).annotate(
            total_amount=Sum('total_amount'),
            purchase_count=Count('id')
        ).order_by('-total_amount')
        
        # Doughnut chart data
        supplier_chart = purchases.values(
            name=F('supplier__business_name')
        ).annotate(
            value=Sum('total_amount')
        ).order_by('-value')[:5]

        # Purchase list for table
        purchase_list = purchases.order_by('-created_at')[:50].values(
            'purchase_no', 'supplier__business_name', 'total_amount', 'status', 'created_at'
        )
        
        return {
            'total_purchase_amount': total_purchases,
            'purchase_count': purchases.count(),
            'top_suppliers': list(top_suppliers),
            'supplier_chart': list(supplier_chart),
            'purchase_list': list(purchase_list)
        }
