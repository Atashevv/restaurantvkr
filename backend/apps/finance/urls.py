from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    DiscountViewSet, PaymentViewSet, ExpenseViewSet,
    FinanceSummaryView, PLReportView, SalaryReportView,
)

router = DefaultRouter()
router.register(r'discounts', DiscountViewSet)
router.register(r'payments', PaymentViewSet, basename='payment')
router.register(r'expenses', ExpenseViewSet, basename='expense')

urlpatterns = [
    path('summary/', FinanceSummaryView.as_view(), name='finance-summary'),
    path('pl/', PLReportView.as_view(), name='finance-pl'),
    path('salary/', SalaryReportView.as_view(), name='finance-salary'),
    path('', include(router.urls)),
]
