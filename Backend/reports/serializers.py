from rest_framework import serializers
from .models import SavedReport, GeneratedReportLog

class SavedReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedReport
        fields = '__all__'
        read_only_fields = ['created_by']

class GeneratedReportLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = GeneratedReportLog
        fields = '__all__'

class RevenueReportSerializer(serializers.Serializer):
    total_revenue = serializers.DecimalField(max_digits=14, decimal_places=2)
    chart_data = serializers.ListField()
    count = serializers.IntegerField()
    sales_list = serializers.ListField(required=False)

class ProfitReportSerializer(serializers.Serializer):
    revenue = serializers.DecimalField(max_digits=14, decimal_places=2)
    cost = serializers.DecimalField(max_digits=14, decimal_places=2)
    expenses = serializers.DecimalField(max_digits=14, decimal_places=2)
    gross_profit = serializers.DecimalField(max_digits=14, decimal_places=2)
    net_profit = serializers.DecimalField(max_digits=14, decimal_places=2)
    margin_percentage = serializers.FloatField()
    monthly_chart = serializers.ListField()
    expense_chart = serializers.ListField()
    product_margins = serializers.ListField(required=False)
    expense_list = serializers.ListField(required=False)
    financial_distribution = serializers.ListField(required=False)

class SupplierAnalyticsSerializer(serializers.Serializer):
    total_purchase_amount = serializers.DecimalField(max_digits=14, decimal_places=2)
    purchase_count = serializers.IntegerField()
    top_suppliers = serializers.ListField()
    supplier_chart = serializers.ListField()
    purchase_list = serializers.ListField(required=False)

class InventoryAnalyticsSerializer(serializers.Serializer):
    low_stock_count = serializers.IntegerField()
    expired_batches_count = serializers.IntegerField()
    top_selling = serializers.ListField()
    stock_status = serializers.ListField(required=False)

class DashboardSummarySerializer(serializers.Serializer):
    revenue = RevenueReportSerializer()
    profit = ProfitReportSerializer()
    inventory = InventoryAnalyticsSerializer()
    suppliers = SupplierAnalyticsSerializer()
