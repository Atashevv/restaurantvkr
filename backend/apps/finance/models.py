import uuid
from django.db import models


class Discount(models.Model):
    """Скидки: процент, фиксированная сумма, комбо."""
    class Type(models.TextChoices):
        PERCENT = 'percent', 'Процент'
        FIXED   = 'fixed',   'Фиксированная сумма'
        COMBO   = 'combo',   'Комбо'

    id            = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name          = models.CharField(max_length=100)
    type          = models.CharField(max_length=20, choices=Type.choices)
    value         = models.DecimalField(max_digits=10, decimal_places=2)
    min_order_sum = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    is_active     = models.BooleanField(default=True)
    valid_from    = models.DateField(null=True, blank=True)
    valid_until   = models.DateField(null=True, blank=True)
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        if self.type == self.Type.PERCENT:
            return f"{self.name} ({self.value}%)"
        return f"{self.name} ({self.value} ₽)"


class Payment(models.Model):
    """Платежи — один заказ может иметь несколько платежей (split bill)."""
    class Method(models.TextChoices):
        CASH = 'cash', 'Наличные'
        CARD = 'card', 'Карта'
        QR   = 'qr',   'QR-код'

    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order      = models.ForeignKey('orders.Order', on_delete=models.PROTECT, related_name='payments')
    amount     = models.DecimalField(max_digits=10, decimal_places=2)
    method     = models.CharField(max_length=20, choices=Method.choices)
    discount   = models.ForeignKey(Discount, on_delete=models.SET_NULL, null=True, blank=True)
    cashier    = models.ForeignKey('staff.Employee', on_delete=models.SET_NULL, null=True, blank=True)
    paid_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-paid_at']

    def __str__(self):
        return f"Payment {self.amount} ₽ ({self.get_method_display()}) — Order {self.order_id}"


class Expense(models.Model):
    """Расходы: продукты, аренда, зарплата и т.д."""
    CATEGORY_CHOICES = [
        ('products', 'Продукты'),
        ('rent', 'Аренда'),
        ('salary', 'Зарплата'),
        ('utilities', 'Коммунальные'),
        ('equipment', 'Оборудование'),
        ('marketing', 'Маркетинг'),
        ('other', 'Прочее'),
    ]

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category    = models.CharField(max_length=100, choices=CATEGORY_CHOICES, default='other')
    amount      = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField(blank=True)
    date        = models.DateField()
    created_by  = models.ForeignKey('staff.Employee', on_delete=models.SET_NULL, null=True, blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date', '-created_at']

    def __str__(self):
        return f"{self.get_category_display()}: {self.amount} ₽ ({self.date})"
