from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Role, Employee, Shift

User = get_user_model()


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ('id', 'name', 'display_name', 'permissions')


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'is_staff', 'is_active')
        read_only_fields = ('id',)


class ShiftSerializer(serializers.ModelSerializer):
    employee_name = serializers.SerializerMethodField()

    class Meta:
        model = Shift
        fields = ('id', 'employee', 'employee_name', 'start_time', 'end_time', 'hours_worked', 'note')

    def get_employee_name(self, obj):
        return f"{obj.employee.first_name} {obj.employee.last_name}"


class EmployeeSerializer(serializers.ModelSerializer):
    role_name = serializers.ReadOnlyField(source='role.display_name')
    username = serializers.SerializerMethodField()

    # Поля для создания аккаунта — принимаются только при записи
    login = serializers.CharField(write_only=True, required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = Employee
        fields = (
            'id', 'role', 'role_name', 'first_name', 'last_name',
            'phone', 'hourly_rate', 'is_active', 'created_at',
            'login', 'password', 'username',
        )
        read_only_fields = ('id', 'created_at')

    def get_username(self, obj):
        """Возвращаем логин связанного User."""
        user = getattr(obj, 'user', None)
        if user:
            return user.username
        return None

    def create(self, validated_data):
        login = validated_data.pop('login', None)
        password = validated_data.pop('password', None)

        employee = Employee.objects.create(**validated_data)

        # Автоматически создаём User, если передан логин и пароль
        if login and password:
            user = User.objects.create_user(
                username=login,
                password=password,
                first_name=employee.first_name,
                last_name=employee.last_name,
                employee=employee,
            )
        elif login:
            # Если только логин — пароль = логин (простой дефолт)
            user = User.objects.create_user(
                username=login,
                password=login,
                first_name=employee.first_name,
                last_name=employee.last_name,
                employee=employee,
            )
        else:
            # Генерируем логин автоматически: first_last
            auto_login = f"{employee.first_name.lower()}_{employee.last_name.lower()}"
            # Убедимся что логин уникален
            base = auto_login
            counter = 1
            while User.objects.filter(username=auto_login).exists():
                auto_login = f"{base}_{counter}"
                counter += 1

            default_password = '123456'
            user = User.objects.create_user(
                username=auto_login,
                password=default_password,
                first_name=employee.first_name,
                last_name=employee.last_name,
                employee=employee,
            )

        return employee

    def update(self, instance, validated_data):
        login = validated_data.pop('login', None)
        password = validated_data.pop('password', None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Обновим User если есть
        user = getattr(instance, 'user', None)
        if user:
            if login:
                user.username = login
            user.first_name = instance.first_name
            user.last_name = instance.last_name
            user.is_active = instance.is_active
            if password:
                user.set_password(password)
            user.save()

        return instance


class EmployeeDetailSerializer(serializers.ModelSerializer):
    role_name = serializers.ReadOnlyField(source='role.display_name')
    shifts = ShiftSerializer(many=True, read_only=True)
    user = serializers.SerializerMethodField()

    class Meta:
        model = Employee
        fields = (
            'id', 'role', 'role_name', 'first_name', 'last_name',
            'phone', 'hourly_rate', 'is_active', 'created_at',
            'shifts', 'user',
        )
        read_only_fields = ('id', 'created_at')

    def get_user(self, obj):
        user = getattr(obj, 'user', None)
        if user:
            return UserSerializer(user).data
        return None


class EmployeeKPISerializer(serializers.Serializer):
    """KPI сотрудника: количество заказов, средний чек, чаевые."""
    total_orders = serializers.IntegerField()
    total_revenue = serializers.DecimalField(max_digits=12, decimal_places=2)
    avg_check = serializers.DecimalField(max_digits=10, decimal_places=2)
    total_tips = serializers.DecimalField(max_digits=10, decimal_places=2)
    hours_worked = serializers.DecimalField(max_digits=10, decimal_places=2)
    revenue_per_hour = serializers.DecimalField(max_digits=10, decimal_places=2)
