from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import BorrowerViewSet, LoanTransactionViewSet, loan_analytics
from .pdfs import generate_loan_receipt, generate_repayment_receipt, generate_loan_statement_pdf, loan_daily_report_pdf

router = DefaultRouter()
router.register(r'borrowers', BorrowerViewSet, basename='borrower')
router.register(r'transactions', LoanTransactionViewSet, basename='loantransaction')

urlpatterns = [
    path('analytics/', loan_analytics, name='loan-analytics'),
    path('receipts/loan/<int:pk>/', generate_loan_receipt, name='loan-receipt'),
    path('receipts/repayment/<int:pk>/', generate_repayment_receipt, name='repayment-receipt'),
    path('statements/<int:pk>/', generate_loan_statement_pdf, name='loan-statement'),
    path('daily-report/pdf/', loan_daily_report_pdf, name='loan-daily-report-pdf'),
    path('', include(router.urls)),
]

