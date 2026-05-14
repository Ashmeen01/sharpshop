from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ReportViewSet, SavedReportViewSet

router = DefaultRouter()
router.register(r'saved', SavedReportViewSet, basename='saved-reports')
router.register(r'', ReportViewSet, basename='reports')

urlpatterns = [
    path('', include(router.urls)),
]
