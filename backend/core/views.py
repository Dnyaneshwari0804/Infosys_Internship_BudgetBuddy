import requests
from rest_framework import generics, viewsets, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response

from django.http import HttpResponse
from django.db.models import Sum
from django.db.models.functions import TruncMonth
from django.conf import settings

from datetime import date
import csv
import logging
import threading

from reportlab.pdfgen import canvas
from openpyxl import Workbook

from .models import (
    User, Expense, Income, Budget,
    SavingsGoal, Notification, Debt
)
from .serializers import *

logger = logging.getLogger(__name__)

# --- Helper function for background email via Resend API ---
def send_email_via_resend(subject, message, recipient_list):
    try:
        requests.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": "Bearer re_DvarubJV_7B7t7GUNDSendqgzvFLST925",
                "Content-Type": "application/json"
            },
            json={
                "from": "onboarding@resend.dev",
                "to": recipient_list,
                "subject": subject,
                "text": message
            },
            timeout=10
        )
    except Exception as e:
        logger.exception(f"Resend API failed: {e}")


# ---------------- AUTH VIEWS ----------------

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


# ---------------- AI & DASHBOARD APIs ----------------

class AIInsightsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        expenses = request.user.expenses.all()

        if not expenses.exists():
            return Response({
                "insight": "🤖 AI Tip: Start logging your expenses so I can analyze your spending habits!"
            })

        top_category = expenses.values('category').annotate(
            total=Sum('amount')
        ).order_by('-total').first()

        total_spent = expenses.aggregate(
            Sum('amount')
        )['amount__sum']

        category_name = top_category['category'].capitalize()
        percentage = (top_category['total'] / total_spent) * 100

        insight_text = (
            f"🤖 AI Tip: You spent {percentage:.1f}% "
            f"of your total expenses on {category_name}. "
        )

        if percentage > 40:
            insight_text += (
                f"Try limiting your {category_name.lower()} "
                "expenses to save more money!"
            )
        else:
            insight_text += (
                "Great job keeping your spending balanced across categories!"
            )

        return Response({"insight": insight_text})


class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # Auto-generate recurring expenses
        today = date.today()

        recurring_expenses = request.user.expenses.filter(
            is_recurring=True,
            recurring_day=today.day
        )

        for exp in recurring_expenses:
            if "(Recurring)" in exp.description:
                continue

            exists = request.user.expenses.filter(
                category=exp.category,
                amount=exp.amount,
                date__year=today.year,
                date__month=today.month,
                description__contains="(Recurring)"
            ).exists()

            if not exists:
                Expense.objects.create(
                    user=request.user,
                    category=exp.category,
                    amount=exp.amount,
                    description=f"{exp.description} (Recurring)",
                    date=today,
                    is_recurring=True,
                    recurring_day=today.day
                )

        total_income = request.user.incomes.aggregate(
            Sum('amount')
        )['amount__sum'] or 0

        total_expense = request.user.expenses.aggregate(
            Sum('amount')
        )['amount__sum'] or 0

        savings = float(total_income) - float(total_expense)

        # Financial health score
        health_score = 50

        if total_income > 0:
            savings_rate = (savings / float(total_income)) * 100

            if savings_rate >= 20:
                health_score = 90
            elif savings_rate >= 10:
                health_score = 70
            elif savings_rate >= 0:
                health_score = 50
            else:
                health_score = 20

        current_month = today.strftime('%Y-%m')

        budget = request.user.budgets.filter(
            month=current_month
        ).first()

        if budget:
            if float(total_expense) <= float(budget.total_amount):
                health_score = min(100, health_score + 10)
            else:
                health_score = max(0, health_score - 20)

        return Response({
            'income': float(total_income),
            'expense': float(total_expense),
            'savings': savings,
            'health_score': health_score
        })


class MonthlyTrendsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        expenses_by_month = request.user.expenses.annotate(
            month=TruncMonth('date')
        ).values('month').annotate(
            total=Sum('amount')
        ).order_by('month')

        incomes_by_month = request.user.incomes.annotate(
            month=TruncMonth('date')
        ).values('month').annotate(
            total=Sum('amount')
        ).order_by('month')

        data_dict = {}

        for inc in incomes_by_month:
            m = inc['month'].strftime('%b %Y')

            if m not in data_dict:
                data_dict[m] = {
                    'month': m,
                    'Income': 0,
                    'Expense': 0
                }

            data_dict[m]['Income'] += float(inc['total'])

        for exp in expenses_by_month:
            m = exp['month'].strftime('%b %Y')

            if m not in data_dict:
                data_dict[m] = {
                    'month': m,
                    'Income': 0,
                    'Expense': 0
                }

            data_dict[m]['Expense'] += float(exp['total'])

        sorted_data = [
            data_dict[k]
            for k in sorted(
                data_dict.keys(),
                key=lambda x: list(data_dict.keys()).index(x)
            )
        ]

        return Response(sorted_data)


# ---------------- EXPORT VIEWS ----------------

class ExportCSVView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = (
            'attachment; filename="my_expenses.csv"'
        )

        writer = csv.writer(response)
        writer.writerow([
            'Date', 'Category', 'Amount', 'Description'
        ])

        for exp in request.user.expenses.all():
            writer.writerow([
                exp.date,
                exp.category,
                exp.amount,
                exp.description
            ])

        return response


class ExportPDFView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        response = HttpResponse(content_type='application/pdf')
        response['Content-Disposition'] = (
            'attachment; filename="expenses_report.pdf"'
        )

        p = canvas.Canvas(response)
        p.drawString(200, 800, "BudgetBuddy Expense Report")

        y = 750

        p.drawString(50, y, "Date")
        p.drawString(150, y, "Category")
        p.drawString(300, y, "Amount")
        p.drawString(400, y, "Description")

        y -= 20

        for exp in request.user.expenses.all():
            p.drawString(50, y, str(exp.date))
            p.drawString(150, y, exp.category.capitalize())
            p.drawString(300, y, f"₹{exp.amount}")
            p.drawString(400, y, exp.description[:20])

            y -= 20

            if y < 50:
                p.showPage()
                y = 800

        p.showPage()
        p.save()

        return response


class ExportExcelView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )

        response['Content-Disposition'] = (
            'attachment; filename="expenses_report.xlsx"'
        )

        wb = Workbook()
        ws = wb.active
        ws.title = "Expenses"

        ws.append([
            'Date', 'Category', 'Amount', 'Description'
        ])

        for exp in request.user.expenses.all():
            ws.append([
                str(exp.date),
                exp.category,
                float(exp.amount),
                exp.description
            ])

        wb.save(response)

        return response


# ---------------- CLEAR USER DATA ----------------

class ClearDataView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        request.user.expenses.all().delete()
        request.user.incomes.all().delete()
        request.user.budgets.all().delete()
        request.user.goals.all().delete()
        request.user.notifications.all().delete()
        request.user.debts.all().delete()

        return Response(
            {"message": "All data cleared successfully"},
            status=status.HTTP_200_OK
        )


# ---------------- CORE VIEWS ----------------

class ExpenseViewSet(viewsets.ModelViewSet):
    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.request.user.expenses.all()

    def perform_create(self, serializer):
        # Save expense first
        expense = serializer.save(user=self.request.user)

        # Trigger alert only above Rs. 600
        if float(expense.amount) > 600:
            # Create in-app notification
            Notification.objects.create(
                user=self.request.user,
                title="Large Expense Alert",
                message=(f"You spent ₹{expense.amount} on {expense.category}.")
            )

            # Send email in background (so it doesn't block the frontend)
            if self.request.user.email:
                total_income = self.request.user.incomes.aggregate(Sum('amount'))['amount__sum'] or 0
                total_expense = self.request.user.expenses.aggregate(Sum('amount'))['amount__sum'] or 0
                remaining = float(total_income) - float(total_expense)

                email_message = (
                    f"Hello {self.request.user.username},\n\n"
                    f"You logged an expense of ₹{expense.amount} for {expense.category}.\n\n"
                    f"Total Income: ₹{float(total_income):.2f}\n"
                    f"Total Spent: ₹{float(total_expense):.2f}\n"
                    f"Remaining Balance: ₹{remaining:.2f}\n\n"
                    "Best,\nBudgetBuddy"
                )

                # Send in a separate thread using Resend API
                threading.Thread(
                    target=send_email_via_resend,
                    args=(
                        'BudgetBuddy - Large Expense Alert',
                        email_message,
                        [self.request.user.email]
                    )
                ).start()


class IncomeViewSet(viewsets.ModelViewSet):
    serializer_class = IncomeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.request.user.incomes.all()

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class BudgetViewSet(viewsets.ModelViewSet):
    serializer_class = BudgetSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.request.user.budgets.all()

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SavingsGoalViewSet(viewsets.ModelViewSet):
    serializer_class = SavingsGoalSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.request.user.goals.all()

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.request.user.notifications.all()


class DebtViewSet(viewsets.ModelViewSet):
    serializer_class = DebtSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.request.user.debts.all()

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)