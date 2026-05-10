from rest_framework import serializers
from .models import Production, ProductionExpense
from products.serializers import ProductSerializer

class ProductionExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductionExpense
        fields = '__all__'

class ProductionSerializer(serializers.ModelSerializer):
    expenses = ProductionExpenseSerializer(many=True, read_only=True)
    product_details = ProductSerializer(source='product', read_only=True)
    total_cost = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    profit_estimate = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = Production
        fields = '__all__'
        read_only_fields = ['created_by', 'vendor', 'created_at']
