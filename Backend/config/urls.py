"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/4.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from accounts.views import (
    TestSendEmailView,
    NotificationListView,
    UnreadNotificationsView,
    MarkNotificationReadView,
    MarkAllNotificationsReadView,
    NotificationPreferenceView,
    TestNotificationsView,
    AdminNotificationMetricsView,
)

from django.contrib.sitemaps.views import index, sitemap
from seo.sitemaps import ProductSitemap, CategorySitemap, BrandSitemap, ShopSitemap, StaticViewSitemap
from seo.views import robots_txt

sitemaps_dict = {
    'products': ProductSitemap,
    'categories': CategorySitemap,
    'brands': BrandSitemap,
    'shops': ShopSitemap,
    'static': StaticViewSitemap,
}

urlpatterns = [
    path('robots.txt', robots_txt, name='robots_txt'),
    path('sitemap.xml', index, {'sitemaps': sitemaps_dict}, name='django.contrib.sitemaps.views.index'),
    path('sitemap-<section>.xml', sitemap, {'sitemaps': sitemaps_dict}, name='django.contrib.sitemaps.views.sitemap'),

    path('ashmeen-control/', admin.site.urls),
    path('api/test/send-email/', TestSendEmailView.as_view(), name='test_send_email'),
    path('api/auth/', include('accounts.urls')),
    
    # Notifications Routing
    path('api/notifications/', NotificationListView.as_view(), name='notification_list'),
    path('api/notifications/unread/', UnreadNotificationsView.as_view(), name='notification_unread'),
    path('api/notifications/<int:pk>/mark-read/', MarkNotificationReadView.as_view(), name='notification_mark_read'),
    path('api/notifications/mark-all-read/', MarkAllNotificationsReadView.as_view(), name='notification_mark_all_read'),
    path('api/notifications/preferences/', NotificationPreferenceView.as_view(), name='notification_preferences'),
    path('api/test/notifications/', TestNotificationsView.as_view(), name='test_notifications'),
    path('api/notifications/admin/metrics/', AdminNotificationMetricsView.as_view(), name='admin_notification_metrics'),

    path('api/vendors/', include('vendors.urls')),
    path('api/subscription/', include('subscriptions.urls')),
    path('api/products/', include('products.urls')),
    path('api/marketplace/', include('marketplace.urls')),
    path('api/orders/', include('orders.urls')),
    path('api/payments/', include('payments.urls')),
    path('api/inventory/', include('inventory.urls')),
    path('api/customers/', include('customers.urls')),
    path('api/suppliers/', include('suppliers.urls')),
    path('api/production/', include('production.urls')),
    path('api/reports/', include('reports.urls')),
    path('api/expenses/', include('expenses.urls')),
    path('api/loans/', include('loans.urls')),
]

if settings.DEBUG:
    from django.views.static import serve as static_serve
    
    def cache_controlled_serve(request, path, document_root=None, show_indexes=False):
        response = static_serve(request, path, document_root, show_indexes)
        if response.status_code == 200:
            response["Cache-Control"] = "public, max-age=31536000, immutable"
        return response

    urlpatterns += [
        path(f'{settings.MEDIA_URL.lstrip("/")}<path:path>', cache_controlled_serve, {'document_root': settings.MEDIA_ROOT}),
        path(f'{settings.STATIC_URL.lstrip("/")}<path:path>', cache_controlled_serve, {'document_root': settings.STATIC_ROOT}),
    ]
