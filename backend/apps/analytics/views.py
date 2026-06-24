from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions
from django.db.models import Sum, Count, Avg, F, ExpressionWrapper, DecimalField
from django.db.models.functions import TruncDate, TruncHour, TruncWeek, TruncMonth, ExtractHour
from django.utils import timezone
from datetime import datetime, timedelta
from decimal import Decimal

from apps.orders.models import Order, OrderItem
from apps.staff.models import Employee, Shift
from core.permissions import IsAdminOrManager


def _parse_date_range(request):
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


class SalesAnalyticsView(APIView):
    """Продажи за период с группировкой по дням/неделям/месяцам."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        date_from, date_to = _parse_date_range(request)
        group_by = request.query_params.get('group_by', 'day')

        orders_qs = Order.objects.filter(
            status='paid',
            closed_at__date__gte=date_from,
            closed_at__date__lte=date_to,
        )

        if group_by == 'week':
            trunc = TruncWeek('closed_at')
        elif group_by == 'month':
            trunc = TruncMonth('closed_at')
        else:
            trunc = TruncDate('closed_at')

        data = list(
            orders_qs.annotate(period=trunc)
            .values('period')
            .annotate(
                revenue=Sum('total'),
                orders=Count('id'),
                avg_check=Avg('total'),
                guests=Sum('guests'),
            )
            .order_by('period')
        )

        for d in data:
            d['period'] = str(d['period'])
            d['revenue'] = float(d['revenue'] or 0)
            d['avg_check'] = round(float(d['avg_check'] or 0), 2)
            d['guests'] = d['guests'] or 0

        totals = orders_qs.aggregate(
            total_revenue=Sum('total'),
            total_orders=Count('id'),
            avg_check=Avg('total'),
            total_guests=Sum('guests'),
        )

        return Response({
            'period_from': str(date_from),
            'period_to': str(date_to),
            'group_by': group_by,
            'total_revenue': float(totals['total_revenue'] or 0),
            'total_orders': totals['total_orders'] or 0,
            'avg_check': round(float(totals['avg_check'] or 0), 2),
            'total_guests': totals['total_guests'] or 0,
            'data': data,
        })


class ABCAnalysisView(APIView):
    """ABC-анализ блюд: классификация по вкладу в выручку."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        date_from, date_to = _parse_date_range(request)

        items = list(
            OrderItem.objects.filter(
                order__status='paid',
                order__closed_at__date__gte=date_from,
                order__closed_at__date__lte=date_to,
            )
            .values(name=F('item__name'), menu_item_id=F('item__id'))
            .annotate(
                total_revenue=Sum(F('price') * F('quantity'), output_field=DecimalField()),
                total_qty=Sum('quantity'),
                order_count=Count('order', distinct=True),
            )
            .order_by('-total_revenue')
        )

        grand_total = sum(float(i['total_revenue']) for i in items)

        # ABC classification
        cumulative = 0
        for item in items:
            item['total_revenue'] = float(item['total_revenue'])
            item['item_id'] = str(item['menu_item_id'])
            del item['menu_item_id']
            pct = (item['total_revenue'] / grand_total * 100) if grand_total > 0 else 0
            cumulative += pct
            item['revenue_pct'] = round(pct, 1)
            item['cumulative_pct'] = round(cumulative, 1)

            if cumulative <= 80:
                item['category'] = 'A'
            elif cumulative <= 95:
                item['category'] = 'B'
            else:
                item['category'] = 'C'

        summary = {
            'A': {'count': 0, 'revenue': 0},
            'B': {'count': 0, 'revenue': 0},
            'C': {'count': 0, 'revenue': 0},
        }
        for item in items:
            cat = item['category']
            summary[cat]['count'] += 1
            summary[cat]['revenue'] += item['total_revenue']

        return Response({
            'period_from': str(date_from),
            'period_to': str(date_to),
            'total_revenue': grand_total,
            'total_items': len(items),
            'summary': summary,
            'items': items,
        })


class TopItemsView(APIView):
    """Топ блюд по выручке/количеству."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        date_from, date_to = _parse_date_range(request)
        limit = int(request.query_params.get('limit', 10))
        sort_by = request.query_params.get('sort', 'revenue')  # revenue | quantity

        items = list(
            OrderItem.objects.filter(
                order__status='paid',
                order__closed_at__date__gte=date_from,
                order__closed_at__date__lte=date_to,
            )
            .values(name=F('item__name'), menu_item_id=F('item__id'))
            .annotate(
                total_revenue=Sum(F('price') * F('quantity'), output_field=DecimalField()),
                total_qty=Sum('quantity'),
                avg_price=Avg('price'),
            )
            .order_by(f'-total_{"revenue" if sort_by == "revenue" else "qty"}')[:limit]
        )

        for item in items:
            item['total_revenue'] = float(item['total_revenue'])
            item['avg_price'] = round(float(item['avg_price'] or 0), 2)
            item['item_id'] = str(item['menu_item_id'])
            del item['menu_item_id']

        return Response({
            'period_from': str(date_from),
            'period_to': str(date_to),
            'sort_by': sort_by,
            'items': items,
        })


class HourlyAnalyticsView(APIView):
    """Продажи по часам суток — тепловая карта загрузки."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        date_from, date_to = _parse_date_range(request)

        hourly = list(
            Order.objects.filter(
                status='paid',
                closed_at__date__gte=date_from,
                closed_at__date__lte=date_to,
            )
            .annotate(hour=ExtractHour('closed_at'))
            .values('hour')
            .annotate(
                revenue=Sum('total'),
                orders=Count('id'),
                avg_check=Avg('total'),
            )
            .order_by('hour')
        )

        # Fill missing hours with zeros
        hour_map = {h['hour']: h for h in hourly}
        full_data = []
        for h in range(24):
            if h in hour_map:
                d = hour_map[h]
                full_data.append({
                    'hour': h,
                    'label': f'{h:02d}:00',
                    'revenue': float(d['revenue'] or 0),
                    'orders': d['orders'] or 0,
                    'avg_check': round(float(d['avg_check'] or 0), 2),
                })
            else:
                full_data.append({
                    'hour': h,
                    'label': f'{h:02d}:00',
                    'revenue': 0,
                    'orders': 0,
                    'avg_check': 0,
                })

        peak_hour = max(full_data, key=lambda x: x['orders'])

        return Response({
            'period_from': str(date_from),
            'period_to': str(date_to),
            'peak_hour': peak_hour['label'],
            'peak_orders': peak_hour['orders'],
            'data': full_data,
        })


class StaffKPIView(APIView):
    """KPI всех сотрудников за период."""
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        date_from, date_to = _parse_date_range(request)

        employees = Employee.objects.filter(is_active=True).select_related('role')
        result = []

        for emp in employees:
            orders_qs = emp.orders.filter(
                status='paid',
                closed_at__date__gte=date_from,
                closed_at__date__lte=date_to,
            )
            order_agg = orders_qs.aggregate(
                total_orders=Count('id'),
                total_revenue=Sum('total'),
                avg_check=Avg('total'),
            )

            shifts_agg = emp.shifts.filter(
                start_time__date__gte=date_from,
                end_time__date__lte=date_to,
                hours_worked__isnull=False,
            ).aggregate(
                total_hours=Sum('hours_worked'),
                shift_count=Count('id'),
            )

            total_orders = order_agg['total_orders'] or 0
            total_revenue = float(order_agg['total_revenue'] or 0)
            total_hours = float(shifts_agg['total_hours'] or 0)

            result.append({
                'employee_id': str(emp.id),
                'employee_name': f'{emp.first_name} {emp.last_name}',
                'role': emp.role.display_name or emp.role.name,
                'total_orders': total_orders,
                'total_revenue': total_revenue,
                'avg_check': round(float(order_agg['avg_check'] or 0), 2),
                'total_hours': total_hours,
                'shift_count': shifts_agg['shift_count'] or 0,
                'revenue_per_hour': round(total_revenue / total_hours, 2) if total_hours > 0 else 0,
            })

        result.sort(key=lambda x: x['total_revenue'], reverse=True)

        return Response({
            'period_from': str(date_from),
            'period_to': str(date_to),
            'employees': result,
        })
