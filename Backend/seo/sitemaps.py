from django.contrib.sitemaps import Sitemap
from django.conf import settings
from products.models import Product, Category, Brand
from vendors.models import VendorShop

FRONTEND_URL = getattr(settings, 'SOFTWARE_WEBSITE', 'https://starnoor.com').rstrip('/')

class ProductSitemap(Sitemap):
    changefreq = "daily"
    priority = 0.8

    def items(self):
        return Product.objects.filter(is_active=True, is_master_visible=True, product_type='ecommerce')

    def lastmod(self, obj):
        return obj.updated_at

    def location(self, obj):
        return f"/products/{obj.slug}"

    def get_urls(self, page=1, site=None, protocol=None):
        # Override to use frontend URL domain instead of Django Sites framework
        urls = super().get_urls(page, site, protocol)
        for url in urls:
            url['location'] = f"{FRONTEND_URL}{url['location']}"
        return urls

class CategorySitemap(Sitemap):
    changefreq = "weekly"
    priority = 0.9

    def items(self):
        return Category.objects.filter(is_active=True)

    def lastmod(self, obj):
        return obj.created_at

    def location(self, obj):
        return f"/category/{obj.slug}"

    def get_urls(self, page=1, site=None, protocol=None):
        urls = super().get_urls(page, site, protocol)
        for url in urls:
            url['location'] = f"{FRONTEND_URL}{url['location']}"
        return urls

class BrandSitemap(Sitemap):
    changefreq = "weekly"
    priority = 0.7

    def items(self):
        return Brand.objects.filter(is_active=True)

    def lastmod(self, obj):
        return obj.created_at

    def location(self, obj):
        return f"/brands/{obj.slug}"

    def get_urls(self, page=1, site=None, protocol=None):
        urls = super().get_urls(page, site, protocol)
        for url in urls:
            url['location'] = f"{FRONTEND_URL}{url['location']}"
        return urls

class ShopSitemap(Sitemap):
    changefreq = "weekly"
    priority = 0.7

    def items(self):
        return VendorShop.objects.all()

    def location(self, obj):
        return f"/shops/{obj.slug}"

    def get_urls(self, page=1, site=None, protocol=None):
        urls = super().get_urls(page, site, protocol)
        for url in urls:
            url['location'] = f"{FRONTEND_URL}{url['location']}"
        return urls

class StaticViewSitemap(Sitemap):
    changefreq = "monthly"
    priority = 0.5

    def items(self):
        return [
            '',
            '/marketplace',
            '/auth/login',
            '/auth/register',
        ]

    def location(self, item):
        return item

    def get_urls(self, page=1, site=None, protocol=None):
        urls = super().get_urls(page, site, protocol)
        for url in urls:
            url['location'] = f"{FRONTEND_URL}{url['location']}"
        return urls
