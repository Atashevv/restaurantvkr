from rest_framework.permissions import BasePermission


class IsAdminOrManager(BasePermission):
    """Доступ только admin или manager."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        employee = getattr(request.user, 'employee', None)
        if not employee:
            return request.user.is_superuser
        return employee.role.name in ['admin', 'manager']


class IsAdminOnly(BasePermission):
    """Доступ только admin."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        employee = getattr(request.user, 'employee', None)
        if not employee:
            return request.user.is_superuser
        return employee.role.name == 'admin'


class IsWaiterOwner(BasePermission):
    """
    Официант видит только свои заказы.
    Admin/manager/cashier видят все.
    """

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False
        employee = getattr(request.user, 'employee', None)
        if not employee:
            return request.user.is_superuser
        if employee.role.name in ['admin', 'manager', 'cashier']:
            return True
        return getattr(obj, 'waiter', None) == employee


class IsCookOrAbove(BasePermission):
    """Доступ для cook, manager, admin."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        employee = getattr(request.user, 'employee', None)
        if not employee:
            return request.user.is_superuser
        return employee.role.name in ['admin', 'manager', 'cook']
