from django.contrib import admin
from .models import Category, Product, ProductImage, ProductVariant, ProductVideo

class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1

class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1

class ProductVideoInline(admin.TabularInline):
    model = ProductVideo
    extra = 1

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'is_active', 'created_at']
    prepopulated_fields = {'slug': ('name',)}
    list_filter = ['is_active']
    search_fields = ['name']

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'vendor', 'shop', 'category', 'price', 'quantity', 'is_master_visible', 'is_active', 'source']
    list_filter = ['is_active', 'is_master_visible', 'source', 'category', 'created_at']
    search_fields = ['name', 'vendor__business_name', 'shop__shop_name']
    inlines = [ProductImageInline, ProductVideoInline, ProductVariantInline]
    readonly_fields = ['slug']

@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):
    list_display = ['product', 'created_at']

@admin.register(ProductVariant)
class ProductVariantAdmin(admin.ModelAdmin):
    list_display = ['product', 'size', 'color', 'quantity']

@admin.register(ProductVideo)
class ProductVideoAdmin(admin.ModelAdmin):
    list_display = ['product', 'created_at']
