from django.contrib import admin
from .models import Category, MenuItem, ModifierGroup, Modifier

class ModifierInline(admin.TabularInline):
    model = Modifier
    extra = 1

class ModifierGroupInline(admin.TabularInline):
    model = ModifierGroup
    extra = 1

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'sort_order', 'is_active', 'created_at')
    list_filter = ('is_active',)
    search_fields = ('name',)

@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'price', 'is_active', 'sort_order')
    list_filter = ('category', 'is_active')
    search_fields = ('name', 'description')
    inlines = [ModifierGroupInline]

@admin.register(ModifierGroup)
class ModifierGroupAdmin(admin.ModelAdmin):
    list_display = ('name', 'item', 'is_required', 'multi_select')
    inlines = [ModifierInline]

@admin.register(Modifier)
class ModifierAdmin(admin.ModelAdmin):
    list_display = ('name', 'group', 'price_delta')
