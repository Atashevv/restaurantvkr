#!/usr/bin/env python3
"""Пересобираем фронтенд и обновляем dist в nginx контейнере"""
import paramiko
import time
import sys
import io

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
USER = "root"
PASSWORD = "cJq543oYEB9COG"
PROJECT_DIR = "/opt/resto"

def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)

def run(ssh, cmd, timeout=300):
    log(f">>> {cmd[:100]}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    code = stdout.channel.recv_exit_status()
    if out.strip():
        for line in out.strip().split('\n')[-25:]:
            print(f"    {line}")
    if err.strip() and code != 0:
        for line in err.strip().split('\n')[-10:]:
            print(f"    [ERR] {line}")
    return code, out

log(f"Connecting to {HOST}...")
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
log("SSH OK")

# Проверяем что там в frontend папке
log("=" * 60)
log("Checking frontend structure on server...")
run(ssh, f"ls {PROJECT_DIR}/frontend/")
run(ssh, f"ls {PROJECT_DIR}/frontend/src/ 2>/dev/null | head -20 || echo 'NO SRC DIR'")

# Проверяем package.json
run(ssh, f"cat {PROJECT_DIR}/frontend/package.json | head -20")

# Проверяем дату текущего dist
log("Current dist date:")
run(ssh, f"stat {PROJECT_DIR}/frontend/dist/assets/*.js 2>/dev/null | grep Modify | head -3 || echo 'no js files'")

# Запускаем сборку с явным выводом
log("=" * 60)
log("Building frontend (this takes 1-3 min)...")
build_cmd = (
    f"cd {PROJECT_DIR}/frontend && "
    f"docker run --rm "
    f"-v {PROJECT_DIR}/frontend:/app "
    f"-w /app "
    f"node:20-alpine "
    f"sh -c 'npm ci --prefer-offline 2>&1 | tail -5 && npm run build 2>&1'"
)
code, out = run(ssh, build_cmd, timeout=300)
if code != 0:
    log(f"WARNING: build exited with code {code}")
else:
    log("Build SUCCESS!")

# Проверяем новый dist
log("New dist files:")
run(ssh, f"ls -la {PROJECT_DIR}/frontend/dist/assets/ | head -10")
run(ssh, f"stat {PROJECT_DIR}/frontend/dist/assets/*.js 2>/dev/null | grep Modify | head -3")

# Проверяем где nginx берёт файлы
log("=" * 60)
log("Checking nginx volume mounts...")
run(ssh, "docker inspect resto-nginx-1 --format '{{json .Mounts}}' 2>/dev/null | python3 -c \"import sys,json; [print(m['Source'],'->',m['Destination']) for m in json.load(sys.stdin)]\"")

# Копируем dist в nginx контейнер если нужно
log("Copying dist to nginx container...")
run(ssh, 
    f"docker cp {PROJECT_DIR}/frontend/dist/. resto-nginx-1:/usr/share/nginx/html/",
    timeout=60
)

# Перезагружаем nginx
run(ssh, "docker exec resto-nginx-1 nginx -s reload")

log("=" * 60)
log("Verifying...")
run(ssh, "curl -s -o /dev/null -w 'HTTP: %{http_code}' http://localhost/")
run(ssh, "curl -s http://localhost/ | grep -o '<title>[^<]*</title>'")

ssh.close()
log("DONE! Visit: https://restsystem.online")
