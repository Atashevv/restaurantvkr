from celery import shared_task
from django.db.models import Sum, Count, Avg
from django.utils import timezone
from datetime import timedelta


@shared_task(name='analytics.generate_daily_report')
def generate_daily_sales_report(target_date=None):
    """
    Генерирует SalesReport за указанный день.
    По умолчанию — за вчера. Вызывается Celery Beat в 00:05.
    """
    from apps.analytics.models import SalesReport
    from apps.orders.models import Order, OrderItem
    from apps.finance.models import Payment

    if target_date is None:
        target_date = (timezone.now() - timedelta(days=1)).date()

    # Оплаченные заказы за день
    orders_qs = Order.objects.filter(
        status='paid',
        closed_at__date=target_date,
    )

    order_agg = orders_qs.aggregate(
        total_revenue=Sum('total'),
        total_orders=Count('id'),
        avg_check=Avg('total'),
        covers=Sum('guests'),
    )

    total_revenue = order_agg['total_revenue'] or 0
    total_orders = order_agg['total_orders'] or 0
    avg_check = round(float(order_agg['avg_check'] or 0), 2)
    covers = order_agg['covers'] or 0

    # Топ-10 блюд по выручке за день
    top_items_qs = OrderItem.objects.filter(
        order__status='paid',
        order__closed_at__date=target_date,
    ).values(
        'item__name'
    ).annotate(
        total_qty=Count('id'),
        total_revenue=Sum('price'),
    ).order_by('-total_revenue')[:10]

    top_items = [
        {
            'name': t['item__name'],
            'quantity': t['total_qty'],
            'revenue': float(t['total_revenue']),
        }
        for t in top_items_qs
    ]

    # Разбивка по методам оплаты
    payment_methods = Payment.objects.filter(
        paid_at__date=target_date,
    ).values('method').annotate(total=Sum('amount'))
    payment_split = {pm['method']: float(pm['total']) for pm in payment_methods}

    # Upsert — обновим если уже есть
    report, created = SalesReport.objects.update_or_create(
        date=target_date,
        defaults={
            'total_revenue': total_revenue,
            'total_orders': total_orders,
            'avg_check': avg_check,
            'covers': covers,
            'top_items': top_items,
            'payment_split': payment_split,
        }
    )

    return f"SalesReport for {target_date}: {total_revenue} ₽, {total_orders} orders"
