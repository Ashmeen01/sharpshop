from rest_framework import serializers
from .models import Order, OrderItem
from products.serializers import ProductSerializer

class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')
    product_image = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'product_image', 'quantity', 'price', 'size', 'color']
        
    def get_product_image(self, obj):
        request = self.context.get('request')
        if obj.product and obj.product.images.exists():
            image_url = obj.product.images.first().image.url
            if request:
                return request.build_absolute_uri(image_url)
            return image_url
        return None

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    customer_name = serializers.SerializerMethodField()
    vendor_name = serializers.ReadOnlyField(source='vendor.business_name')

    class Meta:
        model = Order
        fields = [
            'id', 'vendor', 'vendor_name', 'customer', 'customer_name', 'full_name', 'email', 
            'phone', 'address', 'total_amount', 'status', 'items', 
            'created_at', 'updated_at'
        ]
        read_only_fields = ['customer', 'total_amount', 'status', 'vendor']

    def get_customer_name(self, obj):
        if obj.customer:
            return f"{obj.customer.first_name} {obj.customer.last_name}".strip() or obj.customer.username
        return obj.full_name
