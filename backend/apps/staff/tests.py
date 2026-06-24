import pytest
from django.urls import reverse
from rest_framework.test import APIClient
from apps.staff.models import Role, Employee, User, Shift
from django.utils import timezone


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def admin_role(db):
    return Role.objects.create(name='admin', permissions={})


@pytest.fixture
def manager_role(db):
    return Role.objects.create(name='manager', permissions={})


@pytest.fixture
def waiter_role(db):
    return Role.objects.create(name='waiter', permissions={})


@pytest.fixture
def admin_employee(db, admin_role):
    return Employee.objects.create(
        first_name='Admin', last_name='User',
        role=admin_role, is_active=True
    )


@pytest.fixture
def manager_employee(db, manager_role):
    return Employee.objects.create(
        first_name='Manager', last_name='User',
        role=manager_role, is_active=True
    )


@pytest.fixture
def waiter_employee(db, waiter_role):
    return Employee.objects.create(
        first_name='Waiter', last_name='User',
        role=waiter_role, is_active=True
    )


@pytest.fixture
def admin_user(db, admin_employee):
    user = User.objects.create_user(
        username='admin_user', password='testpass123',
        employee=admin_employee
    )
    return user


@pytest.fixture
def manager_user(db, manager_employee):
    return User.objects.create_user(
        username='manager_user', password='testpass123',
        employee=manager_employee
    )


@pytest.fixture
def waiter_user(db, waiter_employee):
    return User.objects.create_user(
        username='waiter_user', password='testpass123',
        employee=waiter_employee
    )


@pytest.fixture
def auth_admin(api_client, admin_user):
    api_client.force_authenticate(user=admin_user)
    return api_client


@pytest.fixture
def auth_manager(api_client, manager_user):
    api_client.force_authenticate(user=manager_user)
    return api_client


@pytest.fixture
def auth_waiter(api_client, waiter_user):
    api_client.force_authenticate(user=waiter_user)
    return api_client


# --- Tests: Employee CRUD ---

@pytest.mark.django_db
class TestEmployeePermissions:

    def test_list_employees_authenticated(self, auth_waiter):
        """Все авторизованные могут читать список."""
        url = '/api/v1/staff/employees/'
        res = auth_waiter.get(url)
        assert res.status_code == 200

    def test_create_employee_as_admin(self, auth_admin, waiter_role):
        """Admin может создавать сотрудников."""
        url = '/api/v1/staff/employees/'
        data = {
            'first_name': 'New', 'last_name': 'Employee',
            'role': str(waiter_role.id), 'hourly_rate': '150.00',
            'is_active': True,
        }
        res = auth_admin.post(url, data, format='json')
        assert res.status_code == 201

    def test_create_employee_as_waiter_forbidden(self, auth_waiter, waiter_role):
        """Официант не может создавать сотрудников."""
        url = '/api/v1/staff/employees/'
        data = {
            'first_name': 'New', 'last_name': 'Employee',
            'role': str(waiter_role.id), 'hourly_rate': '150.00',
        }
        res = auth_waiter.post(url, data, format='json')
        assert res.status_code == 403

    def test_delete_employee_soft(self, auth_admin, waiter_employee):
        """Удаление — мягкое (деактивация)."""
        url = f'/api/v1/staff/employees/{waiter_employee.id}/'
        res = auth_admin.delete(url)
        assert res.status_code == 204
        waiter_employee.refresh_from_db()
        assert waiter_employee.is_active is False

    def test_delete_employee_as_waiter_forbidden(self, auth_waiter, manager_employee):
        """Официант не может удалять сотрудников."""
        url = f'/api/v1/staff/employees/{manager_employee.id}/'
        res = auth_waiter.delete(url)
        assert res.status_code == 403


# --- Tests: Shifts ---

@pytest.mark.django_db
class TestShifts:

    def test_start_shift(self, auth_waiter, waiter_employee):
        """Открыть смену."""
        url = '/api/v1/staff/shifts/start_shift/'
        res = auth_waiter.post(url)
        assert res.status_code == 201
        assert res.data['end_time'] is None

    def test_cannot_start_shift_twice(self, auth_waiter, waiter_employee):
        """Нельзя открыть две смены."""
        url = '/api/v1/staff/shifts/start_shift/'
        auth_waiter.post(url)
        res = auth_waiter.post(url)
        assert res.status_code == 400

    def test_end_shift(self, auth_waiter, waiter_employee):
        """Закрыть смену."""
        Shift.objects.create(
            employee=waiter_employee,
            start_time=timezone.now() - timezone.timedelta(hours=4)
        )
        url = '/api/v1/staff/shifts/end_shift/'
        res = auth_waiter.post(url)
        assert res.status_code == 200
        assert res.data['hours_worked'] is not None

    def test_end_shift_no_active(self, auth_waiter):
        """Ошибка, если нет активной смены."""
        url = '/api/v1/staff/shifts/end_shift/'
        res = auth_waiter.post(url)
        assert res.status_code == 400


# --- Tests: KPI ---

@pytest.mark.django_db
class TestEmployeeKPI:

    def test_kpi_returns_data(self, auth_admin, admin_employee):
        """KPI возвращает корректную структуру."""
        url = f'/api/v1/staff/employees/{admin_employee.id}/kpi/'
        res = auth_admin.get(url)
        assert res.status_code == 200
        assert 'total_orders' in res.data
        assert 'avg_check' in res.data
        assert 'total_tips' in res.data
        assert 'hours_worked' in res.data

    def test_kpi_zero_for_new_employee(self, auth_admin, admin_employee):
        """Новый сотрудник — нули в KPI."""
        url = f'/api/v1/staff/employees/{admin_employee.id}/kpi/'
        res = auth_admin.get(url)
        assert res.data['total_orders'] == 0
        assert float(res.data['total_revenue']) == 0


# --- Tests: Roles ---

@pytest.mark.django_db
class TestRoles:

    def test_list_roles(self, auth_waiter):
        """Все авторизованные видят роли."""
        url = '/api/v1/staff/roles/'
        res = auth_waiter.get(url)
        assert res.status_code == 200

    def test_me_returns_role(self, auth_waiter, waiter_employee):
        """Me эндпоинт возвращает роль."""
        url = '/api/v1/staff/me/'
        res = auth_waiter.get(url)
        assert res.status_code == 200
        assert res.data.get('role') == 'waiter'
