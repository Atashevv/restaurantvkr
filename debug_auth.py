#!/usr/bin/env python3
import paramiko, sys, io, time
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username="root", password="cJq543oYEB9COG", timeout=30)

def run(cmd, timeout=30):
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    code = stdout.channel.recv_exit_status()
    print(f"\n=== {cmd[:80]} ===")
    if out.strip():
        for line in out.strip().split('\n')[-30:]:
            print(f"  {line}")
    return code, out

# Логи backend
run("cd /opt/resto && docker compose -f docker-compose.prod.yml logs backend --tail=40")

# Тест авторизации напрямую
run("curl -sk -X POST https://restsystem.online/api/v1/auth/login/ -H 'Content-Type: application/json' -d '{\"username\":\"admin\",\"password\":\"admin\"}' | python3 -m json.tool 2>/dev/null || echo 'parse error'")

# Проверяем всех пользователей в БД
run("cd /opt/resto && docker compose -f docker-compose.prod.yml exec -T backend python manage.py shell -c \"from django.contrib.auth import get_user_model; U=get_user_model(); [print(u.username, u.is_active, u.is_superuser) for u in U.objects.all()]\"")

# Проверяем URL авторизации
run("cd /opt/resto && docker compose -f docker-compose.prod.yml exec -T backend python manage.py show_urls 2>/dev/null | grep auth || echo 'show_urls not available'")
run("curl -sk https://restsystem.online/api/v1/auth/login/ -X POST -H 'Content-Type: application/json' -d '{\"username\":\"waiter1\",\"password\":\"waiter1\"}' 2>&1 | head -5")

# Проверяем настройки CORS и JWT в конфиге
run("cd /opt/resto && docker compose -f docker-compose.prod.yml exec -T backend python manage.py shell -c \"from django.conf import settings; print('JWT_COOKIE_SECURE:', getattr(settings,'JWT_COOKIE_SECURE',None)); print('CORS:', settings.CORS_ALLOWED_ORIGINS)\"")

ssh.close()
print("DONE")
