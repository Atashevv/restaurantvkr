#!/usr/bin/env python3
"""Full login test - simulates browser flow from HTTPS"""
import paramiko, sys, io, time
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
USER = "root"
PASSWORD = "cJq543oYEB9COG"

def run(ssh, cmd):
    print(f"\n{'='*60}")
    print(f">>> {cmd}")
    print('='*60)
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=30)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    if out.strip(): print(out.strip())
    if err.strip(): print(f"STDERR: {err.strip()}")
    return out

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
print(f"[{time.strftime('%H:%M:%S')}] Connecting...")
ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
print("Connected!\n")

print("="*60)
print("  TEST 1: HTTPS site loads?")
print("="*60)
run(ssh, "curl -sSL -o /dev/null -w 'HTTP: %{http_code}\\nRedirect: %{redirect_url}\\nFinal URL: %{url_effective}\\n' https://restsystem.online")

print("\n" + "="*60)
print("  TEST 2: API login via HTTPS (simulating browser)")
print("="*60)
run(ssh, """curl -sSL -X POST https://restsystem.online/api/v1/auth/login/ \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://restsystem.online' \
  -H 'Referer: https://restsystem.online/login' \
  -D - \
  -d '{"username":"admin","password":"Admin123!"}' 2>&1""")

print("\n" + "="*60)
print("  TEST 3: CORS preflight (OPTIONS request)")
print("="*60)
run(ssh, """curl -sSL -X OPTIONS https://restsystem.online/api/v1/auth/login/ \
  -H 'Origin: https://restsystem.online' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type' \
  -D - -o /dev/null 2>&1""")

print("\n" + "="*60)
print("  TEST 4: Check frontend dist index.html content")
print("="*60)
run(ssh, "cat /opt/resto/frontend/dist/index.html 2>&1")

print("\n" + "="*60)
print("  TEST 5: Check what VITE_API_URL is baked into JS")
print("="*60)
run(ssh, "grep -o 'VITE_API_URL[^\"]*' /opt/resto/frontend/dist/assets/*.js 2>&1 || echo 'not found'")
run(ssh, "grep -oP '(baseURL|apiUrl|api/v1)[^\"]*\"[^\"]*\"' /opt/resto/frontend/dist/assets/*.js 2>&1 | head -5 || echo 'not found'")
run(ssh, "grep -oP 'baseURL:\"[^\"]*\"' /opt/resto/frontend/dist/assets/*.js 2>&1 || echo 'checking alt pattern...'")
run(ssh, "grep -oP \"baseURL:['\\\"][^'\\\"]*['\\\"]\" /opt/resto/frontend/dist/assets/*.js 2>&1 | head -5")

print("\n" + "="*60)
print("  TEST 6: Check CORS settings in Django")
print("="*60)
run(ssh, """docker exec resto-backend-1 python -c "
import django; import os
os.environ['DJANGO_SETTINGS_MODULE']='config.settings.prod'
django.setup()
from django.conf import settings
print('CORS_ALLOW_ALL:', getattr(settings, 'CORS_ALLOW_ALL_ORIGINS', 'NOT SET'))
print('CORS_ALLOWED:', getattr(settings, 'CORS_ALLOWED_ORIGINS', 'NOT SET'))
print('CORS_CREDENTIALS:', getattr(settings, 'CORS_ALLOW_CREDENTIALS', 'NOT SET'))
print('ALLOWED_HOSTS:', settings.ALLOWED_HOSTS)
print('JWT_COOKIE_SECURE:', settings.SIMPLE_JWT.get('AUTH_COOKIE_SECURE', 'NOT SET'))
print('JWT_COOKIE_SAMESITE:', settings.SIMPLE_JWT.get('AUTH_COOKIE_SAMESITE', 'NOT SET'))
" 2>&1""")

print("\n" + "="*60)
print("  TEST 7: Check nginx full SSL config")
print("="*60)
run(ssh, "docker exec resto-nginx-1 cat /etc/nginx/conf.d/default.conf 2>&1")

ssh.close()
print(f"\n[{time.strftime('%H:%M:%S')}] All tests done!")
