from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Sum, Count, Avg, Q, F, DecimalField, ExpressionWrapper
from django.db.models.functions import TruncDate
from django.utils import timezone
from datetime import datetime, timedelta
from decimal import Decimal

from .models import Discount, Payment, Expense
from .serializers import (
    DiscountSerializer, PaymentSerializer, ExpenseSerializer,
    FinanceSummarySerializer, PLReportSerializer,
)
from apps.orders.models import Order
from apps.staff.models import Employee, Shift
from core.permissions import IsAdminOrManager


def _parse_date_range(request):
    """Парсит date_from и date_to из query params."""
    date_from = request.query_params.get('from')
    date_to = request.query_params.get('to')

    if date_from:
        date_from = datetime.strptime(date_from, '%Y-%m-%d').date()
    else:
        date_from = timezone.now().date() - timedelta(days=30)

    if date_to:
        date_to = datetime.strptime(date_to, '%Y-%m-%d').date()
    else:
        date_to = timezone.now().date()

    return date_from, date_to


def _calculate_salary_data(date_from, date_to):
    """Рассчитывает зарплаты сотрудников из смен за период."""
    employees = Employee.objects.filter(is_active=True).select_related('role')

    salary_list = []
    total_salary = Decimal('0.00')

    for emp in employees:
        shifts = Shift.objects.filter(
            employee=emp,
            start_time__date__gte=date_from,
            end_time__date__lte=date_to,
            end_time__isnull=False,
            hours_worked__isnull=False,
        )
        total_hours = shifts.aggregate(total=Sum('hours_worked'))['total'] or Decimal('0.00')
        shift_count = shifts.count()
        hourly_rate = emp.hourly_rate or Decimal('0.00')
        salary = total_hours * hourly_rate

        if shift_count > 0 or hourly_rate > 0:
            salary_list.append({
                'employee_id': str(emp.id),
                'employee_name': f"{emp.first_name} {emp.last_name}",
                'role': emp.role.display_name or emp.role.name,
                'hourly_rate': float(hourly_rate),
                'total_hours': float(total_hours),
                'shift_count': shift_count,
                'salary': float(salary),
            })
            total_salary += salary

    # Сортируем по зарплате (убывание)
    salary_list.sort(key=lambda x: x['salary'], reverse=True)
    return salary_list, float(total_salary)


class DiscountViewSet(viewsets.ModelViewSet):
    """CRUD скидок — только admin/manager."""
    queryset = Discount.objects.all()
    serializer_class = DiscountSerializer

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.IsAuthenticated()]
        return [IsAdminOrManager()]


class PaymentViewSet(viewsets.ModelViewSet):
    """История платежей с фильтрацией."""
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Payment.objects.select_related(
            'order', 'order__table', 'discount', 'cashier'
        ).all()

        # Фильтр по дате
        date = self.request.query_params.get('date')
        if date:
            qs = qs.filter(paid_at__date=date)

        date_from = self.request.query_params.get('from')
        date_to = self.request.query_params.get('to')
        if date_from:
            qs = qs.filter(paid_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(paid_at__date__lte=date_to)

        # Фильтр по методу оплаты
        method = self.request.query_params.get('method')
        if method:
            qs = qs.filter(method=method)

        return qs

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsAdminOrManager()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        employee = getattr(self.request.user, 'employee', None)
        serializer.save(cashier=employee)


class ExpenseViewSet(viewsets.ModelViewSet):
    """CRUD расходов — admin/manager."""
    serializer_class = ExpenseSerializer

    def get_queryset(self):
        qs = Expense.objects.select_related('created_by').all()

        date = self.request.query_params.get('date')
        if date:
            qs = qs.filter(date=date)

        date_from = self.request.query_params.get('from')
        date_to = self.request.query_params.get('to')
        if date_from:
            qs = qs.filter(date__gte=date_from)
        if date_to:
            qs = qs.filter(date__lte=date_to)

        category = self.request.query_params.get('category')
        if category:
            qs = qs.filter(category=category)

        return qs

    def get_permissions(self):
        if self.action == 'list':
            return [permissions.IsAuthenticated()]
        return [IsAdminOrManager()]

    def perform_create(self, serializer):
        employee = getattr(self.request.user, 'employee', None)
        serializer.save(created_by=employee)


class SalaryReportView(APIView):
    """Отчёт по зарплатам: часы × ставка за период по каждому сотруднику."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        date_from, date_to = _parse_date_range(request)
        salary_list, total_salary = _calculate_salary_data(date_from, date_to)

        return Response({
            'period_from': str(date_from),
            'period_to': str(date_to),
            'total_salary': total_salary,
            'employees': salary_list,
        })


class FinanceSummaryView(APIView):
    """Финансовая сводка за период: выручка, расходы, зарплаты, прибыль, средний чек."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        date_from, date_to = _parse_date_range(request)

        # Агрегация по оплаченным заказам
        orders_qs = Order.objects.filter(
            status='paid',
            closed_at__date__gte=date_from,
            closed_at__date__lte=date_to,
        )
        order_agg = orders_qs.aggregate(
            total_revenue=Sum('total'),
            total_orders=Count('id'),
            avg_check=Avg('total'),
        )

        total_revenue = order_agg['total_revenue'] or 0
        total_orders = order_agg['total_orders'] or 0
        avg_check = round(float(order_agg['avg_check'] or 0), 2)

        # Расходы (ручные)
        expenses_agg = Expense.objects.filter(
            date__gte=date_from,
            date__lte=date_to,
        ).aggregate(total=Sum('amount'))
        manual_expenses = float(expenses_agg['total'] or 0)

        # Зарплаты (из смен)
        _, total_salary = _calculate_salary_data(date_from, date_to)

        # Итого расходы = ручные + зарплаты
        total_expenses = manual_expenses + total_salary

        # Разбивка по методам оплаты
        payment_methods = Payment.objects.filter(
            paid_at__date__gte=date_from,
            paid_at__date__lte=date_to,
        ).values('method').annotate(total=Sum('amount'))
        payment_split = {pm['method']: float(pm['total']) for pm in payment_methods}

        # Выручка по дням
        daily = orders_qs.annotate(
            day=TruncDate('closed_at')
        ).values('day').annotate(
            revenue=Sum('total'),
            count=Count('id'),
        ).order_by('day')
        daily_revenue = [
            {'date': str(d['day']), 'revenue': float(d['revenue']), 'orders': d['count']}
            for d in daily
        ]

        data = {
            'total_revenue': total_revenue,
            'total_orders': total_orders,
            'avg_check': avg_check,
            'total_expenses': total_expenses,
            'total_salary': total_salary,
            'manual_expenses': manual_expenses,
            'net_profit': float(total_revenue) - total_expenses,
            'payment_split': payment_split,
            'daily_revenue': daily_revenue,
        }

        return Response(data)


class PLReportView(APIView):
    """P&L (Profit & Loss) отчёт — включает зарплаты из смен."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        date_from, date_to = _parse_date_range(request)

        # Выручка
        total_revenue = Order.objects.filter(
            status='paid',
            closed_at__date__gte=date_from,
            closed_at__date__lte=date_to,
        ).aggregate(total=Sum('total'))['total'] or 0

        # Расходы — общая сумма и разбивка по категориям
        expenses_qs = Expense.objects.filter(
            date__gte=date_from,
            date__lte=date_to,
        )
        manual_expenses = float(expenses_qs.aggregate(total=Sum('amount'))['total'] or 0)

        expense_breakdown = list(
            expenses_qs.values('category').annotate(
                total=Sum('amount'),
                count=Count('id'),
            ).order_by('-total')
        )
        # Добавим display names
        category_map = dict(Expense.CATEGORY_CHOICES)
        for eb in expense_breakdown:
            eb['category_display'] = category_map.get(eb['category'], eb['category'])
            eb['total'] = float(eb['total'])

        # Зарплаты из смен
        salary_list, total_salary = _calculate_salary_data(date_from, date_to)

        # Добавляем зарплату как отдельную категорию в breakdown
        if total_salary > 0:
            expense_breakdown.append({
                'category': 'salary_shifts',
                'category_display': 'Зарплата (из смен)',
                'total': total_salary,
                'count': len([s for s in salary_list if s['salary'] > 0]),
            })
            # Пересортируем
            expense_breakdown.sort(key=lambda x: x['total'], reverse=True)

        total_expenses = manual_expenses + total_salary

        # Выручка по дням
        revenue_by_day = list(
            Order.objects.filter(
                status='paid',
                closed_at__date__gte=date_from,
                closed_at__date__lte=date_to,
            ).annotate(
                day=TruncDate('closed_at')
            ).values('day').annotate(
                total=Sum('total')
            ).order_by('day')
        )
        for r in revenue_by_day:
            r['day'] = str(r['day'])
            r['total'] = float(r['total'])

        # Расходы по дням
        expenses_by_day = list(
            expenses_qs.values('date').annotate(
                total=Sum('amount')
            ).order_by('date')
        )
        for e in expenses_by_day:
            e['date'] = str(e['date'])
            e['total'] = float(e['total'])

        data = {
            'period_from': date_from,
            'period_to': date_to,
            'total_revenue': total_revenue,
            'total_expenses': total_expenses,
            'total_salary': total_salary,
            'manual_expenses': manual_expenses,
            'gross_profit': float(total_revenue) - total_expenses,
            'expense_breakdown': expense_breakdown,
            'salary_details': salary_list,
            'revenue_by_day': revenue_by_day,
            'expenses_by_day': expenses_by_day,
        }

        return Response(data)
