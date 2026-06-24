from django.contrib import admin
from .models import Discount, Payment, Expense


@admin.register(Discount)
class DiscountAdmin(admin.ModelAdmin):
    list_display = ('name', 'type', 'value', 'is_active', 'valid_from', 'valid_until')
    list_filter = ('type', 'is_active')
    search_fields = ('name',)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('id', 'order', 'amount', 'method', 'cashier', 'paid_at')
    list_filter = ('method', 'paid_at')
    raw_id_fields = ('order', 'cashier', 'discount')
    date_hierarchy = 'paid_at'


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ('category', 'amount', 'description', 'date', 'created_by')
    list_filter = ('category', 'date')
    search_fields = ('description',)
    date_hierarchy = 'date'
    raw_id_fields = ('created_by',)
