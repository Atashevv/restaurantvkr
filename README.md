# 🍽️ Restaurant Management System

> Полная инструкция по разработке системы автоматизации ресторана.
> Stack: Django REST Framework + React (Vite) + PostgreSQL
> Целевые платформы: Web → PWA → React Native → Desktop (Tauri)

---

## 📋 Содержание

1. [Технический стек](#1-технический-стек)
2. [Структура проекта](#2-структура-проекта)
3. [База данных — модели](#3-база-данных--модели)
4. [API Endpoints](#4-api-endpoints)
5. [Роли и права доступа](#5-роли-и-права-доступа)
6. [Аутентификация и безопасность](#6-аутентификация-и-безопасность)
7. [WebSocket — кухонный экран](#7-websocket--кухонный-экран)
8. [План разработки по этапам](#8-план-разработки-по-этапам)
9. [Первые команды — быстрый старт](#9-первые-команды--быстрый-старт)
10. [Docker Compose](#10-docker-compose)
11. [Переменные окружения](#11-переменные-окружения)
12. [Тестирование](#12-тестирование)
13. [PWA конфигурация](#13-pwa-конфигурация)
14. [Roadmap: Web → Mobile → Desktop](#14-roadmap-web--mobile--desktop)
15. [Важные архитектурные решения](#15-важные-архитектурные-решения)

---

## 1. Технический стек

### Backend
| Технология | Версия | Назначение |
|---|---|---|
| Python | 3.11+ | Язык разработки |
| Django | 4.2 LTS | Web-фреймворк |
| Django REST Framework | 3.15+ | REST API |
| djangorestframework-simplejwt | 5.3+ | JWT аутентификация |
| Django Channels | 4.0+ | WebSocket (кухня, real-time) |
| Celery | 5.3+ | Фоновые задачи (отчёты, агрегации) |
| Redis | 7+ | Брокер Celery + кэш + Channels layer |
| PostgreSQL | 15+ | Основная база данных |
| Gunicorn | — | WSGI сервер для продакшна |
| Daphne | — | ASGI сервер для Channels |
| pytest-django | — | Тестирование |

### Frontend
| Технология | Версия | Назначение |
|---|---|---|
| React | 18+ | UI фреймворк |
| Vite | 5+ | Build tool |
| TypeScript | 5+ | Типизация |
| Tailwind CSS | 3+ | Стили (только rem/%, никаких px для размеров) |
| React Router | v6 | Навигация |
| Zustand | 4+ | Глобальный стейт |
| TanStack Query (React Query) | 5+ | Серверный стейт + кэш |
| Axios | 1.6+ | HTTP клиент |
| Recharts | 2+ | Графики для аналитики |
| vite-plugin-pwa | — | PWA: manifest + Service Worker |

### DevOps
| Технология | Назначение |
|---|---|
| Docker + Docker Compose | Контейнеризация |
| Nginx | Reverse proxy + SSL |
| GitHub Actions | CI/CD |

---

## 2. Структура проекта

```
restaurant-system/
├── README.md                  ← этот файл
├── docker-compose.yml
├── docker-compose.prod.yml
├── .env.example
│
├── backend/
│   ├── config/
│   │   ├── settings/
│   │   │   ├── __init__.py
│   │   │   ├── base.py        ← общие настройки
│   │   │   ├── dev.py         ← DEBUG=True, локальная БД
│   │   │   └── prod.py        ← продакшн настройки
│   │   ├── urls.py            ← корневые маршруты
│   │   ├── wsgi.py
│   │   └── asgi.py            ← для Django Channels
│   │
│   ├── apps/
│   │   ├── menu/
│   │   │   ├── models.py
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── urls.py
│   │   │   ├── admin.py
│   │   │   └── tests/
│   │   │       ├── test_models.py
│   │   │       └── test_api.py
│   │   ├── orders/
│   │   │   ├── models.py
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── consumers.py   ← WebSocket consumer
│   │   │   ├── routing.py     ← WebSocket URL routing
│   │   │   ├── urls.py
│   │   │   ├── admin.py
│   │   │   └── tests/
│   │   ├── staff/
│   │   │   ├── models.py
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── permissions.py ← object-level permissions
│   │   │   ├── urls.py
│   │   │   └── tests/
│   │   ├── finance/
│   │   │   ├── models.py
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── urls.py
│   │   │   └── tests/
│   │   └── analytics/
│   │       ├── models.py
│   │       ├── serializers.py
│   │       ├── views.py
│   │       ├── tasks.py       ← Celery tasks
│   │       └── urls.py
│   │
│   ├── core/
│   │   ├── permissions.py     ← базовые permission классы
│   │   ├── pagination.py
│   │   ├── exceptions.py
│   │   └── middleware.py      ← JWT WS middleware
│   │
│   ├── requirements.txt
│   ├── requirements-dev.txt
│   ├── Dockerfile
│   ├── pytest.ini
│   └── manage.py
│
└── frontend/
    ├── src/
    │   ├── api/
    │   │   ├── client.ts      ← axios instance, interceptors, JWT refresh
    │   │   ├── menu.ts
    │   │   ├── orders.ts
    │   │   ├── staff.ts
    │   │   ├── finance.ts
    │   │   └── analytics.ts
    │   ├── store/
    │   │   ├── authStore.ts
    │   │   └── orderStore.ts
    │   ├── modules/
    │   │   ├── menu/
    │   │   │   ├── components/
    │   │   │   ├── hooks/
    │   │   │   └── pages/
    │   │   ├── orders/
    │   │   │   ├── components/
    │   │   │   │   ├── POSScreen.tsx
    │   │   │   │   ├── TableMap.tsx
    │   │   │   │   └── KitchenScreen.tsx
    │   │   │   ├── hooks/
    │   │   │   │   └── useOrderWebSocket.ts
    │   │   │   └── pages/
    │   │   ├── staff/
    │   │   ├── finance/
    │   │   └── analytics/
    │   ├── shared/
    │   │   ├── components/
    │   │   │   ├── Button.tsx
    │   │   │   ├── Input.tsx
    │   │   │   ├── Modal.tsx
    │   │   │   └── ...
    │   │   ├── layouts/
    │   │   │   ├── MainLayout.tsx
    │   │   │   └── AuthLayout.tsx
    │   │   └── hooks/
    │   │       └── useAuth.ts
    │   ├── router/
    │   │   └── index.tsx      ← защищённые маршруты по ролям
    │   ├── types/
    │   │   └── index.ts       ← общие TypeScript типы
    │   ├── App.tsx
    │   └── main.tsx
    ├── public/
    │   ├── manifest.json      ← PWA манифест
    │   └── icons/             ← иконки для PWA
    ├── vite.config.ts
    ├── tailwind.config.ts
    ├── tsconfig.json
    └── Dockerfile
```

---

## 3. База данных — модели

> ⚠️ **КРИТИЧНО:** Все первичные ключи — `UUID`, не `SERIAL/INTEGER`.
> Причины: (1) безопасность — нельзя перебрать ID, (2) PWA offline — клиент генерирует UUID сам до отправки на сервер.

### 3.1 Модуль Menu

```python
# apps/menu/models.py
import uuid
from django.db import models

class Category(models.Model):
    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name       = models.CharField(max_length=100)
    sort_order = models.IntegerField(default=0)
    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['sort_order', 'name']


class MenuItem(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category    = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='items')
    name        = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    price       = models.DecimalField(max_digits=10, decimal_places=2)
    cost        = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)  # себестоимость
    image_url   = models.URLField(blank=True)
    is_active   = models.BooleanField(default=True)
    sort_order  = models.IntegerField(default=0)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['sort_order', 'name']


class ModifierGroup(models.Model):
    """Группа модификаторов: напр. 'Размер', 'Соус', 'Температура'"""
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    item        = models.ForeignKey(MenuItem, on_delete=models.CASCADE, related_name='modifier_groups')
    name        = models.CharField(max_length=100)
    is_required = models.BooleanField(default=False)
    multi_select = models.BooleanField(default=False)


class Modifier(models.Model):
    """Конкретный вариант: напр. 'Большой', 'Острый', 'Без льда'"""
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    group       = models.ForeignKey(ModifierGroup, on_delete=models.CASCADE, related_name='options')
    name        = models.CharField(max_length=100)
    price_delta = models.DecimalField(max_digits=10, decimal_places=2, default=0)
```

### 3.2 Модуль Orders

```python
# apps/orders/models.py
import uuid
from django.db import models

class Table(models.Model):
    id        = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    number    = models.IntegerField(unique=True)
    zone      = models.CharField(max_length=50, blank=True)  # 'Зал', 'Терраса', 'Бар'
    seats     = models.IntegerField(default=4)
    is_active = models.BooleanField(default=True)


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
```

### 3.3 Модуль Staff

```python
# apps/staff/models.py
import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser

class Role(models.Model):
    """Роли: admin, manager, waiter, cashier, cook"""
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name        = models.CharField(max_length=50, unique=True)
    permissions = models.JSONField(default=dict)  # детальные права

    ADMIN   = 'admin'
    MANAGER = 'manager'
    WAITER  = 'waiter'
    CASHIER = 'cashier'
    COOK    = 'cook'


class Employee(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    role        = models.ForeignKey(Role, on_delete=models.PROTECT)
    first_name  = models.CharField(max_length=100)
    last_name   = models.CharField(max_length=100)
    phone       = models.CharField(max_length=20, blank=True)
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    is_active   = models.BooleanField(default=True)
    created_at  = models.DateTimeField(auto_now_add=True)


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
```

### 3.4 Модуль Finance

```python
# apps/finance/models.py
import uuid
from django.db import models

class Discount(models.Model):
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


class Payment(models.Model):
    class Method(models.TextChoices):
        CASH = 'cash', 'Наличные'
        CARD = 'card', 'Карта'
        QR   = 'qr',   'QR-код'

    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order      = models.ForeignKey('orders.Order', on_delete=models.PROTECT, related_name='payments')
    amount     = models.DecimalField(max_digits=10, decimal_places=2)
    method     = models.CharField(max_length=20, choices=Method.choices)
    discount   = models.ForeignKey(Discount, on_delete=models.SET_NULL, null=True, blank=True)
    cashier    = models.ForeignKey('staff.Employee', on_delete=models.SET_NULL, null=True)
    paid_at    = models.DateTimeField(auto_now_add=True)
    # Split Bill: один заказ может иметь несколько Payment записей


class Expense(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category    = models.CharField(max_length=100)  # 'Продукты', 'Аренда', 'Зарплата'
    amount      = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField(blank=True)
    date        = models.DateField()
    created_by  = models.ForeignKey('staff.Employee', on_delete=models.SET_NULL, null=True)
    created_at  = models.DateTimeField(auto_now_add=True)
```

### 3.5 Модуль Analytics

```python
# apps/analytics/models.py
import uuid
from django.db import models

class SalesReport(models.Model):
    """Агрегированный дневной отчёт — генерируется Celery каждую ночь"""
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
```

---

## 4. API Endpoints

> Все endpoints начинаются с `/api/v1/`
> Все защищены JWT (кроме `/auth/login/` и `/auth/refresh/`)
> Формат ответа: `{ "data": ..., "meta": { "page": 1, "total": 100 } }`

### Auth
```
POST   /api/v1/auth/login/          — логин, возвращает access + refresh
POST   /api/v1/auth/refresh/        — обновить access токен
POST   /api/v1/auth/logout/         — инвалидировать refresh токен
GET    /api/v1/auth/me/             — текущий пользователь + роль
```

### Menu
```
GET    /api/v1/menu/categories/          — список категорий
POST   /api/v1/menu/categories/          — создать (admin/manager)
PUT    /api/v1/menu/categories/{id}/     — редактировать
DELETE /api/v1/menu/categories/{id}/     — удалить (мягкое: is_active=False)

GET    /api/v1/menu/items/               — список блюд (фильтр: ?category=&is_active=)
POST   /api/v1/menu/items/               — создать
GET    /api/v1/menu/items/{id}/          — конкретное блюдо
PUT    /api/v1/menu/items/{id}/          — редактировать
DELETE /api/v1/menu/items/{id}/          — мягкое удаление

GET    /api/v1/menu/modifiers/           — модификаторы (фильтр: ?item_id=)
POST   /api/v1/menu/modifiers/           — создать группу с опциями
```

### Orders
```
GET    /api/v1/orders/                   — список заказов (фильтр: ?status=&date=&waiter=)
POST   /api/v1/orders/                   — создать заказ
GET    /api/v1/orders/{id}/              — детали заказа
PATCH  /api/v1/orders/{id}/              — обновить (статус, позиции)
POST   /api/v1/orders/{id}/pay/          — провести оплату (поддержка split bill)
POST   /api/v1/orders/{id}/cancel/       — отменить

GET    /api/v1/orders/tables/            — список столов со статусом
POST   /api/v1/orders/tables/            — создать стол
PATCH  /api/v1/orders/tables/{id}/       — изменить стол

PATCH  /api/v1/orders/items/{id}/        — изменить статус позиции (для кухни)
```

### Staff
```
GET    /api/v1/staff/employees/          — список сотрудников
POST   /api/v1/staff/employees/          — создать (admin)
GET    /api/v1/staff/employees/{id}/     — профиль сотрудника
PUT    /api/v1/staff/employees/{id}/     — редактировать
DELETE /api/v1/staff/employees/{id}/     — деактивировать

GET    /api/v1/staff/roles/              — список ролей
GET    /api/v1/staff/shifts/             — смены (фильтр: ?employee=&date=)
POST   /api/v1/staff/shifts/start/       — открыть смену
POST   /api/v1/staff/shifts/end/         — закрыть смену
GET    /api/v1/staff/employees/{id}/kpi/ — KPI сотрудника
```

### Finance
```
GET    /api/v1/finance/payments/         — история платежей (фильтр: ?date=&method=)
GET    /api/v1/finance/expenses/         — расходы (фильтр: ?date=&category=)
POST   /api/v1/finance/expenses/         — добавить расход
PUT    /api/v1/finance/expenses/{id}/    — редактировать расход
GET    /api/v1/finance/discounts/        — список скидок
POST   /api/v1/finance/discounts/        — создать скидку
GET    /api/v1/finance/summary/          — итог за период (?from=&to=)
GET    /api/v1/finance/pl/              — P&L отчёт (?from=&to=)
```

### Analytics
```
GET    /api/v1/analytics/sales/          — продажи по периоду (?from=&to=&group_by=day|week|month)
GET    /api/v1/analytics/abc/            — ABC-анализ блюд (?from=&to=)
GET    /api/v1/analytics/top-items/      — топ блюд (?limit=10&from=&to=)
GET    /api/v1/analytics/hourly/         — продажи по часам суток
GET    /api/v1/analytics/staff-kpi/      — KPI всех сотрудников (?from=&to=)
```

### WebSocket
```
ws://host/ws/kitchen/   — кухонный экран (только роль: cook, manager, admin)
ws://host/ws/orders/    — обновления заказов для официантов
```

---

## 5. Роли и права доступа

> Реализовывать через DRF `permissions.py` с **object-level permissions** (`has_object_permission`).
> Официант физически не может получить через API данные чужого заказа.

| Роль | Меню | Заказы | Персонал | Финансы | Аналитика |
|---|---|---|---|---|---|
| `admin` | CRUD | CRUD | CRUD | CRUD | Все |
| `manager` | CRUD | CRUD | Read + Edit | CRUD | Все |
| `waiter` | Read | Свои заказы (CRUD) | — | — | — |
| `cashier` | Read | Read + Pay | — | Payments | — |
| `cook` | Read | Read + Update status | — | — | — |

```python
# core/permissions.py

from rest_framework.permissions import BasePermission

class IsAdminOrManager(BasePermission):
    def has_permission(self, request, view):
        return request.user.employee.role.name in ['admin', 'manager']


class IsWaiterOwner(BasePermission):
    """Официант видит только свои заказы"""
    def has_object_permission(self, request, view, obj):
        if request.user.employee.role.name in ['admin', 'manager', 'cashier']:
            return True
        return obj.waiter == request.user.employee


class IsCookOrAbove(BasePermission):
    def has_permission(self, request, view):
        return request.user.employee.role.name in ['admin', 'manager', 'cook']
```

---

## 6. Аутентификация и безопасность

### JWT токены — хранить в HttpOnly куках (не в localStorage!)

```python
# config/settings/base.py

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=30),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'AUTH_COOKIE': 'access_token',          # имя cookie
    'AUTH_COOKIE_HTTP_ONLY': True,          # недоступен из JS
    'AUTH_COOKIE_SAMESITE': 'Lax',
    'AUTH_COOKIE_SECURE': True,             # только HTTPS в продакшне
}

# CORS настройки
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",  # Vite dev server
]
CORS_ALLOW_CREDENTIALS = True  # обязательно для куков
```

```python
# apps/staff/views.py — кастомный login view

from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.response import Response

class LoginView(TokenObtainPairView):
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        tokens = response.data

        res = Response({'user': get_user_data(request)})
        res.set_cookie(
            key='access_token',
            value=tokens['access'],
            httponly=True,
            secure=True,          # False в dev
            samesite='Lax',
            max_age=1800,
        )
        res.set_cookie(
            key='refresh_token',
            value=tokens['refresh'],
            httponly=True,
            secure=True,
            samesite='Lax',
            max_age=604800,
        )
        return res
```

### Frontend — React Query автообновление токена

```typescript
// src/api/client.ts

import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,  // передавать куки с каждым запросом
})

// Автоматический refresh при 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401) {
      await api.post('/auth/refresh/')
      return api(error.config)
    }
    return Promise.reject(error)
  }
)

export default api
```

---

## 7. WebSocket — кухонный экран

### Backend — Django Channels

```python
# apps/orders/consumers.py

import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async

class KitchenConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        # Аутентификация через middleware (токен из query string)
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close(code=4001)
            return

        role = await self.get_user_role(user)
        if role not in ['admin', 'manager', 'cook']:
            await self.close(code=4003)
            return

        await self.channel_layer.group_add('kitchen', self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard('kitchen', self.channel_name)

    async def order_update(self, event):
        """Рассылка обновления заказа всем на кухне"""
        await self.send_json(event['data'])

    @database_sync_to_async
    def get_user_role(self, user):
        return user.employee.role.name
```

```python
# core/middleware.py — JWT аутентификация для WebSocket

from urllib.parse import parse_qs
from rest_framework_simplejwt.tokens import AccessToken
from django.contrib.auth.models import AnonymousUser
from django.contrib.auth import get_user_model

User = get_user_model()

class TokenAuthMiddleware:
    """Читает JWT из query string: ws://host/ws/kitchen/?token=ACCESS_TOKEN"""
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        query_string = parse_qs(scope['query_string'].decode())
        token = query_string.get('token', [None])[0]

        scope['user'] = AnonymousUser()
        if token:
            try:
                validated = AccessToken(token)
                scope['user'] = await self.get_user(validated['user_id'])
            except Exception:
                pass

        return await self.app(scope, receive, send)

    @staticmethod
    async def get_user(user_id):
        from channels.db import database_sync_to_async
        get = database_sync_to_async(User.objects.select_related('employee__role').get)
        try:
            return await get(id=user_id)
        except User.DoesNotExist:
            return AnonymousUser()
```

### Frontend — хук для WebSocket

```typescript
// src/modules/orders/hooks/useOrderWebSocket.ts

import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'

export function useOrderWebSocket() {
  const wsRef = useRef<WebSocket | null>(null)
  const queryClient = useQueryClient()
  const token = useAuthStore((s) => s.wsToken) // одноразовый WS токен

  useEffect(() => {
    const ws = new WebSocket(`ws://${location.host}/ws/kitchen/?token=${token}`)

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      // Инвалидировать кэш — React Query перезапросит данные
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    }

    wsRef.current = ws
    return () => ws.close()
  }, [token])

  return wsRef
}
```

---

## 8. План разработки по этапам

### Этап 1 — Инфраструктура (1-2 недели)
- [ ] Django проект: config/, apps/, requirements.txt
- [ ] Кастомная модель User (UUID, связь с Employee)
- [ ] React + Vite + TypeScript + Tailwind CSS
- [ ] Docker Compose: django + postgres + redis + frontend
- [ ] `.env` файлы для dev и prod
- [ ] Django CORS настройка
- [ ] JWT login/refresh/logout с HttpOnly куками
- [ ] Axios client с interceptor для авторефреша
- [ ] Zustand authStore
- [ ] React Router с защищёнными маршрутами по ролям
- [ ] Базовый MainLayout + AuthLayout

### Этап 2 — Модуль Меню (1-2 недели)
- [ ] Models: Category, MenuItem, ModifierGroup, Modifier
- [ ] DRF ViewSets + serializers
- [ ] Django admin для управления меню
- [ ] Фильтрация: django-filter (?category=, ?is_active=)
- [ ] React: страница меню с категориями (сетка карточек)
- [ ] Форма создания/редактирования блюда
- [ ] Загрузка и отображение изображений
- [ ] Управление модификаторами
- [ ] **Тесты:** test_models.py, test_api.py (CRUD + права доступа)

### Этап 3 — Модуль Заказы + POS (2-3 недели)
- [ ] Models: Table, Order, OrderItem
- [ ] Статусная машина заказа (new → in_progress → ready → paid)
- [ ] Django Channels: WebSocket consumer + routing
- [ ] TokenAuthMiddleware для WS
- [ ] API: создать заказ, изменить статус, оплатить
- [ ] React: POS-экран для официанта (выбор стола → блюда → подтверждение)
- [ ] Карта столов с живым цветовым статусом
- [ ] Кухонный экран (WebSocket, real-time обновления)
- [ ] Экран кассира + оплата (cash/card/qr + split bill)
- [ ] **Тесты:** жизненный цикл заказа, расчёт суммы со скидкой, split bill

### Этап 4 — Модуль Персонал (1-2 недели)
- [ ] Models: Role, Employee, Shift
- [ ] Object-level permissions: официант видит только свои заказы
- [ ] API: CRUD сотрудников, управление сменами
- [ ] React: список сотрудников + профиль
- [ ] Форма создания сотрудника + назначение роли
- [ ] Учёт смен: открыть/закрыть смену, часы работы
- [ ] KPI сотрудника: кол-во заказов, средний чек, чаевые
- [ ] **Тесты:** permissions по ролям, object-level

### Этап 5 — Финансы (1-2 недели)
- [ ] Models: Payment, Expense, Discount
- [ ] API: история платежей, расходы, P&L
- [ ] Split bill логика: несколько Payment на один Order
- [ ] Celery task: ежедневная генерация SalesReport (в 00:05)
- [ ] React: дашборд выручки (Recharts — линейный + bar chart)
- [ ] P&L отчёт: доходы − расходы = прибыль
- [ ] Фильтры по периоду
- [ ] Экспорт в CSV (backend endpoint → файл)
- [ ] **Тесты:** расчёт P&L, применение скидок, налогов

### Этап 6 — Аналитика (1 неделя)
- [ ] ABC-анализ блюд по выручке (A=80%, B=15%, C=5%)
- [ ] Тренды продаж: день/неделя/месяц
- [ ] Тепловая карта: продажи по часам и дням недели
- [ ] Топ блюд, топ официанты
- [ ] Средний чек динамика
- [ ] React: страница аналитики с интерактивными графиками

### Этап 7 — PWA + Deploy (1 неделя)
- [ ] vite-plugin-pwa: manifest.json + Service Worker
- [ ] Offline кэш: меню (статика), последние заказы
- [ ] UUID для офлайн-создания заказов (клиент генерирует ID)
- [ ] Docker prod конфигурация (Gunicorn + Daphne + Nginx)
- [ ] Nginx: SSL, gzip, статика
- [ ] GitHub Actions: тесты → build → deploy
- [ ] Переменные окружения для продакшна
- [ ] **Финальное тестирование всех модулей**

---

## 9. Первые команды — быстрый старт

### Backend
```bash
# Создать виртуальное окружение
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Установить зависимости
pip install django==4.2 djangorestframework djangorestframework-simplejwt
pip install django-cors-headers django-filter channels channels-redis
pip install celery redis psycopg2-binary python-decouple
pip install pytest-django pytest-cov factory-boy

# Создать проект
django-admin startproject config .

# Создать приложения
python manage.py startapp menu
python manage.py startapp orders
python manage.py startapp staff
python manage.py startapp finance
python manage.py startapp analytics

# Применить миграции
python manage.py makemigrations
python manage.py migrate

# Создать суперпользователя
python manage.py createsuperuser

# Запустить сервер
python manage.py runserver
```

### Frontend
```bash
# Создать React + Vite + TypeScript проект
npm create vite@latest frontend -- --template react-ts
cd frontend

# Установить зависимости
npm install axios @tanstack/react-query zustand react-router-dom recharts
npm install -D tailwindcss postcss autoprefixer
npm install vite-plugin-pwa

# Инициализировать Tailwind
npx tailwindcss init -p

# Запустить
npm run dev
```

---

## 10. Docker Compose

### docker-compose.yml (разработка)
```yaml
version: '3.9'

services:
  db:
    image: postgres:15
    environment:
      POSTGRES_DB: restaurant
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  backend:
    build: ./backend
    command: python manage.py runserver 0.0.0.0:8000
    volumes:
      - ./backend:/app
    ports:
      - "8000:8000"
    env_file: .env
    depends_on:
      - db
      - redis

  celery:
    build: ./backend
    command: celery -A config worker -l info
    volumes:
      - ./backend:/app
    env_file: .env
    depends_on:
      - redis

  celery-beat:
    build: ./backend
    command: celery -A config beat -l info
    volumes:
      - ./backend:/app
    env_file: .env
    depends_on:
      - redis

  frontend:
    build: ./frontend
    command: npm run dev -- --host
    volumes:
      - ./frontend:/app
      - /app/node_modules
    ports:
      - "5173:5173"

volumes:
  postgres_data:
```

---

## 11. Переменные окружения

### .env.example
```env
# Django
SECRET_KEY=your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database
DB_NAME=restaurant
DB_USER=postgres
DB_PASSWORD=secret
DB_HOST=db
DB_PORT=5432

# Redis
REDIS_URL=redis://redis:6379/0

# JWT
JWT_ACCESS_TOKEN_LIFETIME_MINUTES=30
JWT_REFRESH_TOKEN_LIFETIME_DAYS=7
JWT_COOKIE_SECURE=False  # True в продакшне

# CORS
CORS_ALLOWED_ORIGINS=http://localhost:5173

# Celery
CELERY_BROKER_URL=redis://redis:6379/0
CELERY_RESULT_BACKEND=redis://redis:6379/0
```

---

## 12. Тестирование

> ⚠️ Тесты пишутся **одновременно** с кодом (не после). Особенно критично для финансовых расчётов.

```python
# pytest.ini
[pytest]
DJANGO_SETTINGS_MODULE = config.settings.dev
python_files = tests/test_*.py
addopts = --cov=apps --cov-report=term-missing
```

### Что тестировать обязательно
```python
# Пример: apps/orders/tests/test_api.py

import pytest
from decimal import Decimal
from django.urls import reverse

@pytest.mark.django_db
class TestOrderCalculations:
    def test_order_total_with_discount(self, waiter_client, menu_item, discount):
        """Сумма заказа со скидкой 10% рассчитывается правильно"""
        order = create_order(items=[menu_item], discount=discount)
        assert order.total == Decimal('90.00')  # 100 - 10%

    def test_split_bill(self, cashier_client, order):
        """Split bill: два платежа покрывают полную сумму заказа"""
        pay1 = make_payment(order, amount=50, method='cash')
        pay2 = make_payment(order, amount=50, method='card')
        assert order.payments.count() == 2
        assert sum(p.amount for p in order.payments.all()) == order.total

    def test_waiter_cannot_see_other_orders(self, waiter_client, other_order):
        """Официант не видит чужие заказы"""
        url = reverse('orders-detail', kwargs={'pk': other_order.pk})
        response = waiter_client.get(url)
        assert response.status_code == 403
```

---

## 13. PWA конфигурация

### public/manifest.json
```json
{
  "name": "Restaurant System",
  "short_name": "RestApp",
  "description": "Система управления рестораном",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#0F6E56",
  "orientation": "any",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

### vite.config.ts
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false,   // используем свой manifest.json
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        runtimeCaching: [{
          urlPattern: /\/api\/v1\/menu\//,
          handler: 'StaleWhileRevalidate',   // меню доступно офлайн
          options: { cacheName: 'menu-cache' }
        }]
      }
    })
  ]
})
```

---

## 14. Roadmap: Web → Mobile → Desktop

```
Сейчас:
  React + Vite (Web) + vite-plugin-pwa
  → Установка на устройство как приложение
  → Offline кэш меню
  → UUID позволяет создавать заказы офлайн

React Native (следующий этап):
  → Тот же DRF API без изменений
  → Тот же Zustand + React Query
  → Expo для быстрого старта
  → Только замена HTML тегов на RN компоненты:
    div → View,  p → Text,  img → Image
  → SecureStore вместо HttpOnly кук для JWT

Desktop — Tauri (рекомендуется, не Electron):
  → Тот же React код без изменений
  → Нативный доступ к файловой системе (для экспорта)
  → Размер ~10MB (Electron = ~150MB)
  → Установка как обычное приложение
```

### Ключевые правила для переносимости
1. **Никаких `px` для размеров** — только `rem`, `%`, `vw`, `vh`
2. **Только Flexbox и Grid** — без абсолютных позиций для layout
3. **Логика отдельно от JSX** — хуки, stores, api-клиент не содержат HTML
4. **Tailwind классы** — адаптивные префиксы `sm:`, `md:`, `lg:` с первого дня

---

## 15. Важные архитектурные решения

### UUID вместо SERIAL — обязательно
```python
# ✅ Правильно — все модели
id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

# ❌ Неправильно
id = models.AutoField(primary_key=True)  # предсказуемые ID — уязвимость
```

### Мягкое удаление — не DELETE из БД
```python
# Для блюд, сотрудников — никогда не удалять физически
# Причина: исторические заказы должны ссылаться на существующие записи
is_active = models.BooleanField(default=True)

# В ViewSet — фильтровать по умолчанию
def get_queryset(self):
    return MenuItem.objects.filter(is_active=True)
```

### Снапшот цены в заказе — критично
```python
# В OrderItem — цена копируется в момент заказа
# Причина: цена блюда может измениться, но история должна показывать реальную цену
price = models.DecimalField(...)  # цена на момент создания

# При создании OrderItem:
order_item.price = menu_item.price  # копируем, не ссылаемся
order_item.modifiers = serialize_modifiers(selected_modifiers)  # снапшот JSON
```

### Версионирование API — обязательно с первого дня
```python
# config/urls.py
urlpatterns = [
    path('api/v1/', include('apps.urls_v1')),
    # path('api/v2/', include('apps.urls_v2')),  # когда выйдет мобильное приложение
]
```

### Celery задачи для отчётов
```python
# apps/analytics/tasks.py

from celery import shared_task
from celery.schedules import crontab

@shared_task
def generate_daily_report(date_str: str):
    """Запускается каждую ночь в 00:05"""
    # агрегировать данные за день → сохранить в SalesReport
    pass

# config/celery.py
app.conf.beat_schedule = {
    'generate-daily-report': {
        'task': 'apps.analytics.tasks.generate_daily_report',
        'schedule': crontab(hour=0, minute=5),
    },
}
```

---

## ✅ Чеклист перед началом разработки

- [ ] Создана структура папок согласно разделу 2
- [ ] `.env` файл настроен из `.env.example`
- [ ] Docker Compose запускается без ошибок (`docker-compose up`)
- [ ] Django миграции применены, суперпользователь создан
- [ ] JWT login endpoint возвращает токены в HttpOnly куках
- [ ] Frontend получает куку и делает авторизованные запросы
- [ ] Все модели используют UUID primary key
- [ ] pytest запускается и проходит базовые тесты

---

*Версия документа: 1.0 | Стек: Django 4.2 + React 18 + PostgreSQL 15*
