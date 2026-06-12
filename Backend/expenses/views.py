from vendors.permissions import IsInventoryEnabled
from rest_framework import viewsets, permissions
from .models import Expense, ExpenseCategory
from .serializers import ExpenseSerializer, ExpenseCategorySerializer
from vendors.utils import get_vendor

class ExpenseCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = ExpenseCategorySerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        return ExpenseCategory.objects.filter(vendor=vendor)

    def perform_create(self, serializer):
        serializer.save(vendor=get_vendor(self.request.user))

class ExpenseViewSet(viewsets.ModelViewSet):
    serializer_class = ExpenseSerializer
    permission_classes = [permissions.IsAuthenticated, IsInventoryEnabled]

    def get_queryset(self):
        vendor = get_vendor(self.request.user)
        return Expense.objects.filter(vendor=vendor)

    def perform_create(self, serializer):
        serializer.save(
            vendor=get_vendor(self.request.user),
            created_by=self.request.user
        )
