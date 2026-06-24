import uuid
from django.db import models

class Table(models.Model):
    id        = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    number    = models.IntegerField(unique=True)
    zone      = models.CharField(max_length=50, blank=True)  # 'Зал', 'Терраса', 'Бар'
    seats     = models.IntegerField(default=4)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"Table {self.number} ({self.zone})"


class Order(models.Model):
    class Status(models.TextChoices):
        NEW         = 'new',         'Новый'
        IN_PROGRESS = 'in_progress', 'Готовится'
        READY       = 'ready',       'Готов'
        PAID        = 'paid',        'Оплачен'
        CANCELLED   = 'cancelled',   'Отменён'

    class OrderType(models.TextChoices):
        DINE_IN  = 'dine_in',  'В зале'
        TAKEAWAY = 'takeaway', 'С собой'
        DELIVERY = 'delivery', 'Доставка'

    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    table      = models.ForeignKey(Table, on_delete=models.SET_NULL, null=True, blank=True)
    waiter     = models.ForeignKey('staff.Employee', on_delete=models.SET_NULL, null=True,
                                    related_name='orders')
    status     = models.CharField(max_length=20, choices=Status.choices, default=Status.NEW)
    order_type = models.CharField(max_length=20, choices=OrderType.choices, default=OrderType.DINE_IN)
    subtotal   = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount   = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax        = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # НДС
    tips       = models.DecimalField(max_digits=10, decimal_places=2, default=0)  # Чаевые безнал
    total      = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    guests     = models.IntegerField(default=1)  # кол-во гостей
    comment    = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    closed_at  = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Order {self.id} (Table: {self.table.number if self.table else 'N/A'})"


class OrderItem(models.Model):
    class Status(models.TextChoices):
        PENDING  = 'pending',  'Ожидает'
        COOKING  = 'cooking',  'Готовится'
        READY    = 'ready',    'Готово'
        SERVED   = 'served',   'Подано'

    id        = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order     = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    item      = models.ForeignKey('menu.MenuItem', on_delete=models.PROTECT)
    quantity  = models.IntegerField(default=1)
    price     = models.DecimalField(max_digits=10, decimal_places=2)  # цена на момент заказа
    modifiers = models.JSONField(default=list)   # снапшот выбранных модификаторов
    status    = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    comment   = models.TextField(blank=True)

    def __str__(self):
        return f"{self.quantity} x {self.item.name}"
