from rest_framework import serializers
from django.db.models import Sum, Count, Avg, Q
from django.db.models.functions import TruncDate
from .models import Discount, Payment, Expense


class DiscountSerializer(serializers.ModelSerializer):
    type_display = serializers.CharField(source='get_type_display', read_only=True)

    class Meta:
        model = Discount
        fields = (
            'id', 'name', 'type', 'type_display', 'value',
            'min_order_sum', 'is_active', 'valid_from', 'valid_until', 'created_at',
        )
        read_only_fields = ('id', 'created_at')


class PaymentSerializer(serializers.ModelSerializer):
    method_display = serializers.CharField(source='get_method_display', read_only=True)
    order_number = serializers.SerializerMethodField()
    cashier_name = serializers.SerializerMethodField()
    discount_name = serializers.ReadOnlyField(source='discount.name')

    class Meta:
        model = Payment
        fields = (
            'id', 'order', 'order_number', 'amount', 'method', 'method_display',
            'discount', 'discount_name', 'cashier', 'cashier_name', 'paid_at',
        )
        read_only_fields = ('id', 'paid_at')

    def get_order_number(self, obj):
        if obj.order and obj.order.table:
            return f"Стол {obj.order.table.number}"
        return str(obj.order_id)[:8] if obj.order_id else '—'

    def get_cashier_name(self, obj):
        if obj.cashier:
            return f"{obj.cashier.first_name} {obj.cashier.last_name}"
        return None


class ExpenseSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Expense
        fields = (
            'id', 'category', 'category_display', 'amount', 'description',
            'date', 'created_by', 'created_by_name', 'created_at',
        )
        read_only_fields = ('id', 'created_at', 'created_by')

    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return None


class FinanceSummarySerializer(serializers.Serializer):
    """Итоговая сводка за период."""
    total_revenue = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_orders = serializers.IntegerField()
    avg_check = serializers.DecimalField(max_digits=10, decimal_places=2)
    total_expenses = serializers.DecimalField(max_digits=12, decimal_places=2)
    net_profit = serializers.DecimalField(max_digits=12, decimal_places=2)
    payment_split = serializers.DictField()
    daily_revenue = serializers.ListField()


class PLReportSerializer(serializers.Serializer):
    """P&L отчёт: доходы − расходы = прибыль."""
    period_from = serializers.DateField()
    period_to = serializers.DateField()
    total_revenue = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_expenses = serializers.DecimalField(max_digits=12, decimal_places=2)
    gross_profit = serializers.DecimalField(max_digits=12, decimal_places=2)
    expense_breakdown = serializers.ListField()
    revenue_by_day = serializers.ListField()
    expenses_by_day = serializers.ListField()
