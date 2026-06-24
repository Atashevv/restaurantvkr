#!/usr/bin/env python3
"""Диагностика: проверяем ответ login endpoint с куками и CSRF"""
import paramiko, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username="root", password="cJq543oYEB9COG", timeout=30)

def run(cmd, timeout=30):
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    code = stdout.channel.recv_exit_status()
    print(f"\n>>> {cmd[:100]}")
    for line in out.strip().split('\n')[-30:]:
        print(f"  {line}")
    return code, out

# 1) Проверяем заголовки ответа login (включая Set-Cookie)
print("=== Проверяем Set-Cookie заголовки ===")
run("""curl -sk -X POST https://restsystem.online/api/v1/auth/login/ \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://restsystem.online' \
  -d '{"username":"admin","password":"Admin123!"}' \
  -v 2>&1 | grep -E '(Set-Cookie|< HTTP|detail|access_token)'""")

# 2) Проверяем что нет CSRF проблемы
print("\n=== Проверяем CSRF ===")
run("""curl -sk -X POST https://restsystem.online/api/v1/auth/login/ \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://restsystem.online' \
  -H 'Referer: https://restsystem.online/' \
  -d '{"username":"admin","password":"Admin123!"}' 2>&1""")

# 3) Проверяем текущие настройки в Django
print("\n=== Текущие настройки Django ===")
run("""cd /opt/resto && docker compose -f docker-compose.prod.yml exec -T backend python manage.py shell -c "
from django.conf import settings
print('DEBUG:', settings.DEBUG)
print('CSRF_COOKIE_SECURE:', getattr(settings,'CSRF_COOKIE_SECURE',False))
print('SESSION_COOKIE_SECURE:', getattr(settings,'SESSION_COOKIE_SECURE',False))
print('AUTH_COOKIE_SECURE:', settings.SIMPLE_JWT.get('AUTH_COOKIE_SECURE'))
print('AUTH_COOKIE_SAMESITE:', settings.SIMPLE_JWT.get('AUTH_COOKIE_SAMESITE'))
print('CORS_ALLOWED_ORIGINS:', settings.CORS_ALLOWED_ORIGINS)
print('CORS_ALLOW_CREDENTIALS:', settings.CORS_ALLOW_CREDENTIALS)
" """)

# 4) Проверяем X-Forwarded-Proto в nginx
print("\n=== Проверяем X-Forwarded-Proto ===")
run("""curl -sk -X POST https://restsystem.online/api/v1/auth/login/ \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"Admin123!"}' \
  -D - 2>&1 | head -20""")

ssh.close()
print("\nDONE")
