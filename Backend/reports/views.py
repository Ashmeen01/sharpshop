from rest_framework import viewsets, permissions, status
from django.db.models import Count
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import SavedReport, GeneratedReportLog
from .serializers import (
    SavedReportSerializer, GeneratedReportLogSerializer,
    RevenueReportSerializer, ProfitReportSerializer,
    SupplierAnalyticsSerializer, InventoryAnalyticsSerializer,
    DashboardSummarySerializer
)
from .services import (
    RevenueReportService, ProfitReportService,
    SupplierAnalyticsService, InventoryAnalyticsService
)
from .utils import get_date_range
from vendors.utils import get_vendor

class ReportViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def get_params(self, request):
        range_type = request.query_params.get('range', 'month')
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        
        vendor = get_vendor(request.user)
        if not vendor and request.user.is_staff:
            from vendors.models import Vendor
            from inventory.models import ShopSale
            # Try to find a vendor with sales, otherwise take the first
            vendor = Vendor.objects.annotate(
                sale_count=Count('shop_sales')
            ).order_by('-sale_count').first() or Vendor.objects.first()
            
        if not vendor:
            return None, None, None
            
        start_dt, end_dt = get_date_range(range_type, start_date, end_date)
        return vendor, start_dt, end_dt

    @action(detail=False, methods=['get'])
    def dashboard(self, request):
        vendor, start_dt, end_dt = self.get_params(request)
        if not vendor: return Response({'error': 'Vendor required'}, status=400)
        
        revenue_data = RevenueReportService(vendor, start_dt, end_dt).get_report()
        profit_data = ProfitReportService(vendor, start_dt, end_dt).get_report()
        inventory_data = InventoryAnalyticsService(vendor, start_dt, end_dt).get_report()
        supplier_data = SupplierAnalyticsService(vendor, start_dt, end_dt).get_report()
        
        data = {
            'revenue': revenue_data,
            'profit': profit_data,
            'inventory': inventory_data,
            'suppliers': supplier_data
        }
        
        serializer = DashboardSummarySerializer(data)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def revenue(self, request):
        vendor, start_dt, end_dt = self.get_params(request)
        if not vendor: return Response({'error': 'Vendor required'}, status=400)
        
        service = RevenueReportService(vendor, start_dt, end_dt)
        data = service.get_report()
        return Response(RevenueReportSerializer(data).data)

    @action(detail=False, methods=['get'])
    def profit(self, request):
        vendor, start_dt, end_dt = self.get_params(request)
        if not vendor: return Response({'error': 'Vendor required'}, status=400)
        
        service = ProfitReportService(vendor, start_dt, end_dt)
        data = service.get_report()
        return Response(ProfitReportSerializer(data).data)

    @action(detail=False, methods=['get'])
    def suppliers(self, request):
        vendor, start_dt, end_dt = self.get_params(request)
        if not vendor: return Response({'error': 'Vendor required'}, status=400)
        
        service = SupplierAnalyticsService(vendor, start_dt, end_dt)
        data = service.get_report()
        return Response(SupplierAnalyticsSerializer(data).data)

    @action(detail=False, methods=['get'])
    def inventory(self, request):
        vendor, start_dt, end_dt = self.get_params(request)
        if not vendor: return Response({'error': 'Vendor required'}, status=400)
        
        service = InventoryAnalyticsService(vendor, start_dt, end_dt)
        data = service.get_report()
        return Response(InventoryAnalyticsSerializer(data).data)


class SavedReportViewSet(viewsets.ModelViewSet):
    queryset = SavedReport.objects.all()
    serializer_class = SavedReportSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(created_by=self.request.user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
