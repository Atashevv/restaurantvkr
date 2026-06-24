#!/usr/bin/env python3
"""Сбрасывает пароли всех пользователей + исправляет JWT_COOKIE_SECURE для HTTPS"""
import paramiko, sys, io, time
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username="root", password="cJq543oYEB9COG", timeout=30)

def run(cmd, timeout=60):
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    code = stdout.channel.recv_exit_status()
    print(f"\n>>> {cmd[:100]}")
    if out.strip():
        for line in out.strip().split('\n')[-20:]:
            print(f"  {line}")
    return code, out

print("=" * 60)
print("STEP 1: Показываем всех пользователей и их данные")

run("""cd /opt/resto && docker compose -f docker-compose.prod.yml exec -T backend python manage.py shell -c "
from django.contrib.auth import get_user_model
from apps.staff.models import Employee
U = get_user_model()
for u in U.objects.all():
    emp = getattr(u, 'employee', None)
    role = emp.role if emp else 'NO_EMPLOYEE'
    print(f'  username={u.username!r}  active={u.is_active}  role={role}')
" """)

print("=" * 60)
print("STEP 2: Сбрасываем пароли")

# Устанавливаем предсказуемые пароли для всех пользователей
run("""cd /opt/resto && docker compose -f docker-compose.prod.yml exec -T backend python manage.py shell -c "
from django.contrib.auth import get_user_model
U = get_user_model()

passwords = {
    'admin':   'Admin123!',
    'waiter1': 'Waiter123!',
    'cook1':   'Cook123!',
}

for username, password in passwords.items():
    try:
        u = U.objects.get(username=username)
        u.set_password(password)
        u.is_active = True
        u.save()
        print(f'  OK: {username} -> {password}')
    except U.DoesNotExist:
        print(f'  NOT FOUND: {username}')

# Также проверим все остальные юзеры
for u in U.objects.exclude(username__in=passwords.keys()):
    print(f'  OTHER: {u.username} (не изменён)')
" """)

print("=" * 60)
print("STEP 3: Проверяем JWT_COOKIE_SECURE настройку")

# Исправляем JWT_COOKIE_SECURE=True для HTTPS
run("grep JWT_COOKIE_SECURE /opt/resto/.env.prod")
run("sed -i 's/JWT_COOKIE_SECURE=False/JWT_COOKIE_SECURE=True/' /opt/resto/.env.prod")
run("grep JWT_COOKIE_SECURE /opt/resto/.env.prod")

print("=" * 60)
print("STEP 4: Перезапускаем backend")
run("cd /opt/resto && docker compose -f docker-compose.prod.yml restart backend", timeout=60)
time.sleep(12)

print("=" * 60)
print("STEP 5: Тестируем вход")
run("curl -sk -X POST https://restsystem.online/api/v1/auth/login/ -H 'Content-Type: application/json' -d '{\"username\":\"admin\",\"password\":\"Admin123!\"}' 2>&1 | python3 -c \"import sys,json; d=json.load(sys.stdin); print('admin:', d.get('detail'), d.get('user',{}).get('role_code'))\" 2>/dev/null")
run("curl -sk -X POST https://restsystem.online/api/v1/auth/login/ -H 'Content-Type: application/json' -d '{\"username\":\"waiter1\",\"password\":\"Waiter123!\"}' 2>&1 | python3 -c \"import sys,json; d=json.load(sys.stdin); print('waiter1:', d.get('detail'), d.get('user',{}).get('role_code'))\" 2>/dev/null")
run("curl -sk -X POST https://restsystem.online/api/v1/auth/login/ -H 'Content-Type: application/json' -d '{\"username\":\"cook1\",\"password\":\"Cook123!\"}' 2>&1 | python3 -c \"import sys,json; d=json.load(sys.stdin); print('cook1:', d.get('detail'), d.get('user',{}).get('role_code'))\" 2>/dev/null")

ssh.close()
print("\n" + "=" * 60)
print("DONE! Новые пароли:")
print("  admin   -> Admin123!")
print("  waiter1 -> Waiter123!")
print("  cook1   -> Cook123!")
