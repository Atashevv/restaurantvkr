import os
import django
import uuid

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.dev')
django.setup()

from apps.staff.models import Role, Employee, User

def seed():
    # 1. Create Roles
    roles_data = [
        {'name': 'admin', 'permissions': {'all': True}},
        {'name': 'manager', 'permissions': {'staff_read': True, 'staff_edit': True}},
        {'name': 'waiter', 'permissions': {}},
        {'name': 'cook', 'permissions': {}},
        {'name': 'cashier', 'permissions': {}},
    ]
    
    roles = {}
    for r in roles_data:
        role, created = Role.objects.get_or_create(name=r['name'], defaults={'permissions': r['permissions']})
        roles[r['name']] = role
        if created:
            print(f"Created role: {r['name']}")

    # 2. Create Admin User/Employee if not exists
    admin_username = 'admin'
    admin_user = User.objects.filter(username=admin_username).first()
    
    if not admin_user:
        # Create Employee first
        emp = Employee.objects.create(
            first_name='Администратор',
            last_name='Системы',
            role=roles['admin'],
            hourly_rate=1000
        )
        
        # Create User
        user = User.objects.create_superuser(
            username=admin_username,
            password='admin',
            email='admin@example.com',
            employee=emp
        )
        print(f"Created superuser: {admin_username} / admin")
    else:
        print("Admin user already exists.")
        if getattr(admin_user, 'employee', None) is None:
            emp = Employee.objects.create(
                first_name='Администратор',
                last_name='Системы',
                role=roles['admin'],
                hourly_rate=1000
            )
            admin_user.employee = emp
            admin_user.save()
            print("Linked Employee profile to existing admin user.")

    # 3. Create a test Waiter
    waiter_username = 'waiter1'
    if not User.objects.filter(username=waiter_username).exists():
        emp = Employee.objects.create(
            first_name='Иван',
            last_name='Иванов',
            role=roles['waiter'],
            hourly_rate=250,
            phone='+79001112233'
        )
        user = User.objects.create_user(
            username=waiter_username,
            password='password123',
            employee=emp
        )
        print(f"Created waiter: {waiter_username} / password123")

    # 4. Create a test Cook
    cook_username = 'cook1'
    if not User.objects.filter(username=cook_username).exists():
        emp = Employee.objects.create(
            first_name='Пётр',
            last_name='Петров',
            role=roles['cook'],
            hourly_rate=300,
            phone='+79002223344'
        )
        user = User.objects.create_user(
            username=cook_username,
            password='password123',
            employee=emp
        )
        print(f"Created cook: {cook_username} / password123")

if __name__ == '__main__':
    seed()
