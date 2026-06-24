import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.dev')
django.setup()

from apps.menu.models import Category, MenuItem
from apps.orders.models import Table

def seed():
    # 1. Сброс таблиц (опционально) или просто создание отсутствующих
    if Category.objects.exists() and MenuItem.objects.exists() and Table.objects.exists():
        print("Menu and Tables already seeded.")
        return

    # 2. Создание Категорий
    cats_data = [
        {'name': 'Салаты', 'sort_order': 1},
        {'name': 'Супы', 'sort_order': 2},
        {'name': 'Основные блюда', 'sort_order': 3},
        {'name': 'Десерты', 'sort_order': 4},
        {'name': 'Напитки', 'sort_order': 5},
    ]
    
    categories = {}
    for c in cats_data:
        cat, created = Category.objects.get_or_create(name=c['name'], defaults={'sort_order': c['sort_order']})
        categories[c['name']] = cat
        if created:
            print(f"Created category: {c['name']}")

    # 3. Создание Блюд
    items_data = [
        {'category': 'Салаты', 'name': 'Цезарь с курицей', 'price': 520, 'description': 'Романо, куриное филе, пармезан, гренки, соус цезарь', 'sort_order': 1},
        {'category': 'Салаты', 'name': 'Греческий салат', 'price': 420, 'description': 'Огурцы, помидоры, перец, маслины, фета, оливковое масло', 'sort_order': 2},
        {'category': 'Супы', 'name': 'Борщ', 'price': 380, 'description': 'Классический борщ со сметаной', 'sort_order': 1},
        {'category': 'Основные блюда', 'name': 'Стейк Рибай', 'price': 1850, 'description': 'Мраморная говядина', 'sort_order': 1},
        {'category': 'Напитки', 'name': 'Капучино', 'price': 280, 'description': 'Эспрессо, молоко', 'sort_order': 1},
    ]

    for i in items_data:
        cat = categories[i['category']]
        item, created = MenuItem.objects.get_or_create(
            name=i['name'],
            defaults={
                'category': cat,
                'price': i['price'],
                'description': i['description'],
                'sort_order': i['sort_order'],
                'cost': i['price'] * 0.3
            }
        )
        if created:
            print(f"Created item: {i['name']}")

    # 4. Создание Столов
    tables_data = [
        {'number': 1, 'zone': 'Зал', 'seats': 4},
        {'number': 2, 'zone': 'Зал', 'seats': 2},
        {'number': 3, 'zone': 'Терраса', 'seats': 6},
        {'number': 4, 'zone': 'Бар', 'seats': 1},
    ]

    for t in tables_data:
        table, created = Table.objects.get_or_create(number=t['number'], defaults={'zone': t['zone'], 'seats': t['seats']})
        if created:
            print(f"Created table: #{t['number']}")

if __name__ == '__main__':
    seed()
