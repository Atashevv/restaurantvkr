from rest_framework import viewsets, permissions
from django_filters.rest_framework import DjangoFilterBackend
from .models import Category, MenuItem, ModifierGroup, Modifier
from .serializers import CategorySerializer, MenuItemSerializer, ModifierGroupSerializer, ModifierSerializer

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # Admin and managers see all, others only active
        user = self.request.user
        if hasattr(user, 'employee') and user.employee and user.employee.role.name in ['admin', 'manager']:
            return Category.objects.all()
        return Category.objects.filter(is_active=True)

class MenuItemViewSet(viewsets.ModelViewSet):
    queryset = MenuItem.objects.all()
    serializer_class = MenuItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['category', 'is_active']

    def get_queryset(self):
        user = self.request.user
        if hasattr(user, 'employee') and user.employee and user.employee.role.name in ['admin', 'manager']:
            return MenuItem.objects.all()
        return MenuItem.objects.filter(is_active=True)

class ModifierGroupViewSet(viewsets.ModelViewSet):
    queryset = ModifierGroup.objects.all()
    serializer_class = ModifierGroupSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['item']

class ModifierViewSet(viewsets.ModelViewSet):
    queryset = Modifier.objects.all()
    serializer_class = ModifierSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['group']
