from rest_framework import serializers
from .models import Table, Order, OrderItem
from apps.menu.serializers import MenuItemSerializer

class TableSerializer(serializers.ModelSerializer):
    class Meta:
        model = Table
        fields = ['id', 'number', 'zone', 'seats', 'is_active']


class OrderItemSerializer(serializers.ModelSerializer):
    item_details = MenuItemSerializer(source='item', read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'item_details', 'quantity', 'price', 'modifiers', 'status', 'comment']
        read_only_fields = ['price']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    table_details = TableSerializer(source='table', read_only=True)
    table_id = serializers.PrimaryKeyRelatedField(
        queryset=Table.objects.all(),
        source='table',
        write_only=True,
        required=False,
        allow_null=True
    )

    class Meta:
        model = Order
        fields = [
            'id', 'table_id', 'table_details', 'waiter', 'status', 'order_type',
            'subtotal', 'discount', 'tax', 'tips', 'total', 'guests',
            'comment', 'items', 'created_at', 'closed_at'
        ]
        read_only_fields = ['waiter', 'subtotal', 'total', 'created_at', 'closed_at']
