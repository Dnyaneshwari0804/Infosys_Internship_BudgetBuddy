from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import *

router = DefaultRouter()
router.register(r'expenses', ExpenseViewSet, basename='expense')
router.register(r'incomes', IncomeViewSet, basename='income')
router.register(r'budgets', BudgetViewSet, basename='budget')
router.register(r'goals', SavingsGoalViewSet, basename='goal')
router.register(r'notifications', NotificationViewSet, basename='notification')
router.register(r'debts', DebtViewSet, basename='debt') # NEW

urlpatterns = [
    path('register/', RegisterView.as_view()),
    path('token/', TokenObtainPairView.as_view()),
    path('token/refresh/', TokenRefreshView.as_view()),
    path('me/', MeView.as_view()),
    
    path('dashboard-stats/', DashboardStatsView.as_view()),
    path('monthly-trends/', MonthlyTrendsView.as_view()),
    path('ai-insights/', AIInsightsView.as_view()), # NEW
    path('clear-data/', ClearDataView.as_view()),
    
    path('export-csv/', ExportCSVView.as_view()),
    path('export-pdf/', ExportPDFView.as_view()),
    path('export-excel/', ExportExcelView.as_view()),
    
    path('', include(router.urls)),
]