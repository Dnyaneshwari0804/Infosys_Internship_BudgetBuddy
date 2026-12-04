from django.contrib import admin
from django.http import HttpResponse
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('core.urls')),
    # Add a simple root view
    path('', lambda request: HttpResponse("BudgetBuddy API is running!")),
]