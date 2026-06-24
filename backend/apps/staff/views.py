from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from django.utils import timezone
from django.conf import settings
from django.db.models import Count, Avg, Sum, Q
from .models import Role, Employee, Shift, User
from .serializers import (
    RoleSerializer, EmployeeSerializer, EmployeeDetailSerializer,
    ShiftSerializer, UserSerializer, EmployeeKPISerializer
)
from core.permissions import IsAdminOrManager, IsAdminOnly


class LoginView(TokenObtainPairView):
    permission_classes = []

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        tokens = response.data

        try:
            user = User.objects.select_related('employee__role').get(
                username=request.data.get('username')
            )
            user_data = UserSerializer(user).data
            # Include employee role info for frontend store
            if user.employee:
                user_data['role'] = user.employee.role.display_name or user.employee.role.name
                user_data['role_code'] = user.employee.role.name
                user_data['employee_id'] = str(user.employee.id)
        except User.DoesNotExist:
            user_data = None

        res = Response({'detail': 'success', 'user': user_data})

        is_secure = settings.SIMPLE_JWT.get('AUTH_COOKIE_SECURE', False)
        access_max_age = int(settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds())
        refresh_max_age = int(settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds())

        res.set_cookie(
            key='access_token',
            value=tokens['access'],
            httponly=True,
            secure=is_secure,
            samesite='Lax',
            max_age=access_max_age,
        )
        res.set_cookie(
            key='refresh_token',
            value=tokens['refresh'],
            httponly=True,
            secure=is_secure,
            samesite='Lax',
            max_age=refresh_max_age,
        )
        return res


class RefreshView(TokenRefreshView):
    permission_classes = []

    def post(self, request, *args, **kwargs):
        # Читаем refresh token из куков если нет в body
        if 'refresh' not in request.data and 'refresh_token' in request.COOKIES:
            request.data.update({'refresh': request.COOKIES['refresh_token']})

        response = super().post(request, *args, **kwargs)
        tokens = response.data

        is_secure = settings.SIMPLE_JWT.get('AUTH_COOKIE_SECURE', False)
        access_max_age = int(settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds())

        if 'access' in tokens:
            response.set_cookie(
                key='access_token',
                value=tokens['access'],
                httponly=True,
                secure=is_secure,
                samesite='Lax',
                max_age=access_max_age,
            )
            tokens.pop('access', None)
            tokens.pop('refresh', None)
        return response


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        response = Response({'detail': 'Successfully logged out.'})
        response.set_cookie('access_token', '', max_age=0)
        response.set_cookie('refresh_token', '', max_age=0)
        return response


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user_data = UserSerializer(request.user).data
        employee = getattr(request.user, 'employee', None)
        if employee:
            emp_data = EmployeeSerializer(employee).data
            user_data['employee'] = emp_data
            user_data['role'] = employee.role.display_name or employee.role.name
            user_data['role_code'] = employee.role.name
            user_data['employee_id'] = str(employee.id)
        return Response(user_data)


class RoleViewSet(viewsets.ReadOnlyModelViewSet):
    """Роли — только чтение для всех авторизованных."""
    queryset = Role.objects.all()
    serializer_class = RoleSerializer
    permission_classes = [permissions.IsAuthenticated]


class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.select_related('role').all()
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return EmployeeDetailSerializer
        return EmployeeSerializer

    def get_permissions(self):
        """
        Список сотрудников — все авторизованные.
        Создание/изменение/удаление — только admin/manager.
        """
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsAdminOrManager()]
        return [permissions.IsAuthenticated()]

    def perform_destroy(self, instance):
        """Мягкое удаление — деактивация вместо DELETE."""
        instance.is_active = False
        instance.save()

    @action(detail=True, methods=['get'], url_path='kpi')
    def kpi(self, request, pk=None):
        """KPI сотрудника: заказы, выручка, средний чек, чаевые, часы."""
        employee = self.get_object()

        # Агрегируем данные по оплаченным заказам
        orders_qs = employee.orders.filter(status='paid')
        order_agg = orders_qs.aggregate(
            total_orders=Count('id'),
            total_revenue=Sum('total'),
            avg_check=Avg('total'),
            total_tips=Sum('tips'),
        )

        # Считаем суммарные часы по сменам
        shifts_agg = employee.shifts.filter(
            hours_worked__isnull=False
        ).aggregate(total_hours=Sum('hours_worked'))

        total_orders = order_agg['total_orders'] or 0
        total_revenue = order_agg['total_revenue'] or 0
        avg_check = order_agg['avg_check'] or 0
        total_tips = order_agg['total_tips'] or 0
        hours_worked = shifts_agg['total_hours'] or 0

        revenue_per_hour = (
            round(total_revenue / hours_worked, 2)
            if hours_worked > 0 else 0
        )

        data = {
            'total_orders': total_orders,
            'total_revenue': total_revenue,
            'avg_check': avg_check,
            'total_tips': total_tips,
            'hours_worked': hours_worked,
            'revenue_per_hour': revenue_per_hour,
        }
        serializer = EmployeeKPISerializer(data)
        return Response(serializer.data)


class ShiftViewSet(viewsets.ModelViewSet):
    serializer_class = ShiftSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Shift.objects.select_related('employee').all()
        employee_id = self.request.query_params.get('employee')
        date = self.request.query_params.get('date')
        if employee_id:
            qs = qs.filter(employee_id=employee_id)
        if date:
            qs = qs.filter(start_time__date=date)
        return qs.order_by('-start_time')

    @action(detail=False, methods=['post'], url_path='start_shift')
    def start_shift(self, request):
        employee = getattr(request.user, 'employee', None)
        if not employee:
            return Response(
                {'error': 'У пользователя нет профиля сотрудника'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if Shift.objects.filter(employee=employee, end_time__isnull=True).exists():
            return Response(
                {'error': 'Смена уже открыта'},
                status=status.HTTP_400_BAD_REQUEST
            )

        shift = Shift.objects.create(employee=employee, start_time=timezone.now())
        return Response(ShiftSerializer(shift).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='end_shift')
    def end_shift(self, request):
        employee = getattr(request.user, 'employee', None)
        if not employee:
            return Response(
                {'error': 'У пользователя нет профиля сотрудника'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            shift = Shift.objects.get(employee=employee, end_time__isnull=True)
        except Shift.DoesNotExist:
            return Response(
                {'error': 'Активная смена не найдена'},
                status=status.HTTP_400_BAD_REQUEST
            )

        shift.end_time = timezone.now()
        delta = shift.end_time - shift.start_time
        shift.hours_worked = round(delta.total_seconds() / 3600, 2)
        shift.save()
        return Response(ShiftSerializer(shift).data)
