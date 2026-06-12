from vendors.permissions import IsInventoryEnabled
from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from decimal import Decimal, InvalidOperation
from .models import Production
from .serializers import ProductionSerializer
from .services import create_production_run
from inventory.views import get_vendor

class ProductionViewSet(viewsets.ModelViewSet):
    serializer_class = ProductionSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        if self.request.user.is_staff:
            return Production.objects.all()
        return Production.objects.filter(vendor=vendor)

    def create(self, request, *args, **kwargs):
        vendor = get_vendor(request.user)
        if not vendor:
            return Response({'error': 'Vendor profile required'}, status=403)
            
        data = request.data
        try:
            # Safely handle potential empty strings from frontend
            def safe_decimal(val):
                try:
                    if val is None or str(val).strip() == '':
                        return Decimal('0.00')
                    # Remove commas if any
                    clean_val = str(val).replace(',', '').strip()
                    return Decimal(clean_val)
                except (ValueError, TypeError, InvalidOperation):
                    return Decimal('0.00')

            def safe_int(val):
                try:
                    if val is None or str(val).strip() == '':
                        return 0
                    return int(float(str(val).replace(',', '').strip()))
                except (ValueError, TypeError):
                    return 0

            production = create_production_run(
                vendor=vendor,
                user=request.user,
                product_id=data.get('product'),
                quantity=safe_int(data.get('quantity_produced')),
                production_cost=safe_decimal(data.get('production_cost')),
                expected_selling_price=safe_decimal(data.get('expected_selling_price')),
                other_expenses=safe_decimal(data.get('other_expenses')),
                notes=data.get('notes', ''),
                expenses_list=[
                    {'name': exp.get('name'), 'amount': safe_decimal(exp.get('amount'))}
                    for exp in data.get('expenses', [])
                    if exp.get('name') or exp.get('amount')
                ]
            )
            serializer = self.get_serializer(production)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=400)
