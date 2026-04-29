from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CustomerViewSet, SaleViewSet, PaymentViewSet, AccountTypeViewSet

router = DefaultRouter()
router.register(r'list', CustomerViewSet)
router.register(r'sales', SaleViewSet)
router.register(r'payments', PaymentViewSet)
router.register(r'account-types', AccountTypeViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
