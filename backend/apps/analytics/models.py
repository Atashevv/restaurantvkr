import uuid
from django.db import models


class SalesReport(models.Model):
    """Агрегированный дневной отчёт — генерируется Celery каждую ночь."""
    id            = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    date          = models.DateField(unique=True)
    total_revenue = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_orders  = models.IntegerField(default=0)
    avg_check     = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    covers        = models.IntegerField(default=0)       # кол-во гостей
    top_items     = models.JSONField(default=list)       # топ-10 блюд по выручке
    payment_split = models.JSONField(default=dict)       # {'cash': 40, 'card': 55, 'qr': 5}
    abc_data      = models.JSONField(default=dict)       # результаты ABC-анализа
    generated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date']

    def __str__(self):
        return f"SalesReport {self.date} — {self.total_revenue} ₽"
