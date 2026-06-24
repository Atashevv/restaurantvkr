#!/usr/bin/env python3
"""Финальная проверка: задаём имя admin, смотрим логи при входе"""
import paramiko, sys, io, time
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
PROJECT_DIR = "/opt/resto"
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username="root", password="cJq543oYEB9COG", timeout=30)

def run(cmd, timeout=60):
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    code = stdout.channel.recv_exit_status()
    print(f"\n>>> {cmd[:100]}")
    for line in out.strip().split('\n')[-25:]:
        print(f"  {line}")
    return code, out

# Задаём имена пользователям
run("""cd /opt/resto && docker compose -f docker-compose.prod.yml exec -T backend python manage.py shell -c "
from apps.staff.models import User
data = {
    'admin':   ('Администратор', 'Система', 'admin@restsystem.online'),
    'waiter1': ('Алексей', 'Иванов', 'waiter1@restsystem.online'),
    'cook1':   ('Михаил', 'Петров', 'cook1@restsystem.online'),
}
for username, (first, last, email) in data.items():
    try:
        u = User.objects.get(username=username)
        u.first_name = first
        u.last_name = last
        u.email = email
        u.save()
        print(f'  Updated: {username} -> {first} {last}')
    except User.DoesNotExist:
        print(f'  NOT FOUND: {username}')
" """)

# Проверим /staff/me/ endpoint (нужен для checkAuth)
print("\n=== Тест /staff/me/ с cookie ===")
run("""curl -sk -c /tmp/cookies.txt \
  -X POST https://restsystem.online/api/v1/auth/login/ \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://restsystem.online' \
  -d '{"username":"admin","password":"Admin123!"}' > /dev/null && \
  curl -sk -b /tmp/cookies.txt \
  https://restsystem.online/api/v1/staff/me/ \
  -H 'Origin: https://restsystem.online' | python3 -m json.tool 2>/dev/null""")

# Логи сервера при входе
print("\n=== Логи backend (последние) ===")
run(f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml logs backend --tail=20")

ssh.close()
print("\nDONE")
