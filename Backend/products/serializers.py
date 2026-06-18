from rest_framework import serializers
from products.models import Product, Category, Brand, ProductImage, ProductVariant, ProductVideo, ProductReview

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description', 'is_active']

class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ['id', 'name', 'slug', 'description', 'logo']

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

class ProductReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.ReadOnlyField(source='user.full_name')

    class Meta:
        model = ProductReview
        fields = ['id', 'product', 'user', 'user_name', 'rating', 'comment', 'image', 'video', 'created_at']
        read_only_fields = ['user']

class ProductSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    videos = ProductVideoSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    reviews = ProductReviewSerializer(many=True, read_only=True)
    category_name = serializers.ReadOnlyField(source='category.name')
    brand_name = serializers.ReadOnlyField(source='brand.name')
    inventory_category_name = serializers.ReadOnlyField(source='inventory_category.name')
    vendor_name = serializers.ReadOnlyField(source='vendor.business_name')
    shop_name = serializers.ReadOnlyField(source='shop.shop_name')

    class Meta:
        model = Product
        fields = [
            'id', 'vendor', 'shop', 'category', 'category_name', 'brand', 'brand_name', 'inventory_category', 'inventory_category_name', 'vendor_name', 
            'shop_name', 'name', 'barcode', 'gtin', 'mpn', 'condition', 'slug', 'description', 'price', 'quantity', 'reorder_level', 'discount_percentage',
            'is_master_visible', 'is_active', 'product_type', 'source', 'images', 'videos', 'variants', 'reviews',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['vendor', 'shop', 'slug', 'created_at', 'updated_at']

