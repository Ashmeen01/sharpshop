from django.http import HttpResponse
from django.conf import settings

def robots_txt(request):
    frontend_url = getattr(settings, 'SOFTWARE_WEBSITE', 'https://starnoor.com').rstrip('/')
    lines = [
        "User-agent: *",
        "Allow: /",
        "Disallow: /admin/",
        "Disallow: /api/",
        "Disallow: /cart/",
        "Disallow: /checkout/",
        "Disallow: /dashboard/",
        "Disallow: /account/",
        "Disallow: /wishlist/",
        "Disallow: /auth/",
        "",
        f"Sitemap: {frontend_url}/sitemap.xml",
    ]
    return HttpResponse("\n".join(lines), content_type="text/plain")
