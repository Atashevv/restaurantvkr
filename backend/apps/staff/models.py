import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser

class Role(models.Model):
    """Роли: admin, manager, waiter, cashier, cook"""
    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name         = models.CharField(max_length=50, unique=True)
    display_name = models.CharField(max_length=100, blank=True, default='')
    permissions  = models.JSONField(default=dict)

    ADMIN   = 'admin'
    MANAGER = 'manager'
    WAITER  = 'waiter'
    CASHIER = 'cashier'
    COOK    = 'cook'

    DISPLAY_NAMES = {
        'admin':   'Администратор',
        'manager': 'Менеджер',
        'waiter':  'Официант',
        'cashier': 'Кассир',
        'cook':    'Повар',
    }

    class Meta:
        ordering = ['name']

    def save(self, *args, **kwargs):
        if not self.display_name and self.name in self.DISPLAY_NAMES:
            self.display_name = self.DISPLAY_NAMES[self.name]
        super().save(*args, **kwargs)

    def __str__(self):
        return self.display_name or self.name

class Employee(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    role        = models.ForeignKey(Role, on_delete=models.PROTECT)
    first_name  = models.CharField(max_length=100)
    last_name   = models.CharField(max_length=100)
    phone       = models.CharField(max_length=20, blank=True)
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    is_active   = models.BooleanField(default=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.first_name} {self.last_name}"

class User(AbstractUser):
    """Кастомная модель пользователя, привязанная к сотруднику"""
    id       = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, null=True, blank=True)
    # username + password наследуются от AbstractUser

class Shift(models.Model):
    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee     = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='shifts')
    start_time   = models.DateTimeField()
    end_time     = models.DateTimeField(null=True, blank=True)
    hours_worked = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    note         = models.TextField(blank=True)
