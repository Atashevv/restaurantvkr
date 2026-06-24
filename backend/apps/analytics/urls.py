from django.urls import path
from .views import (
    SalesAnalyticsView, ABCAnalysisView, TopItemsView,
    HourlyAnalyticsView, StaffKPIView,
)

urlpatterns = [
    path('sales/', SalesAnalyticsView.as_view(), name='analytics-sales'),
    path('abc/', ABCAnalysisView.as_view(), name='analytics-abc'),
    path('top-items/', TopItemsView.as_view(), name='analytics-top-items'),
    path('hourly/', HourlyAnalyticsView.as_view(), name='analytics-hourly'),
    path('staff-kpi/', StaffKPIView.as_view(), name='analytics-staff-kpi'),
]
