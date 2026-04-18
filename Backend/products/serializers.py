from rest_framework import serializers
from .models import Product, Category, ProductImage, ProductVariant, ProductVideo

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description']

class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'created_at']

class ProductVideoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVideo
        fields = ['id', 'video', 'created_at']

class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ['id', 'size', 'color', 'quantity']

class ProductSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    videos = ProductVideoSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    category_name = serializers.ReadOnlyField(source='category.name')
    vendor_name = serializers.ReadOnlyField(source='vendor.business_name')
    shop_name = serializers.ReadOnlyField(source='shop.shop_name')

    class Meta:
        model = Product
        fields = [
            'id', 'vendor', 'shop', 'category', 'category_name', 'vendor_name', 
            'shop_name', 'name', 'slug', 'description', 'price', 'quantity', 
            'is_master_visible', 'is_active', 'source', 'images', 'videos', 'variants', 
            'created_at', 'updated_at'
        ]
        read_only_fields = ['vendor', 'shop', 'is_master_visible', 'slug']
