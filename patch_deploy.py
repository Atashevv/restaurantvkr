#!/usr/bin/env python3
"""
Патч-деплой: обновляет только изменённые файлы на сервере restsystem.online
и перезапускает backend + пересобирает frontend.
"""
import paramiko
import time
import sys
import io
import os

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
USER = "root"
PASSWORD = "cJq543oYEB9COG"
PROJECT_DIR = "/opt/resto"
LOCAL_BASE = os.path.dirname(os.path.abspath(__file__))

def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)

def run(ssh, cmd, timeout=300):
    log(f">>> {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    code = stdout.channel.recv_exit_status()
    if out.strip():
        for line in out.strip().split('\n')[-20:]:
            print(f"    {line}")
    if err.strip() and code != 0:
        for line in err.strip().split('\n')[-10:]:
            print(f"    [ERR] {line}")
    return code, out

def upload(sftp, local_path, remote_path):
    log(f"Uploading {os.path.basename(local_path)} -> {remote_path}")
    sftp.put(local_path, remote_path)
    log(f"  OK: {remote_path}")

# ── Connect ──────────────────────────────────────────────────────────────────
log(f"Connecting to {HOST}...")
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
sftp = ssh.open_sftp()
log("SSH + SFTP OK")

# ══════════════════════════════════════════════════════════════════════════════
# ШАГ 1: Обновляем backend-файлы
# ══════════════════════════════════════════════════════════════════════════════
log("=" * 60)
log("STEP 1: Patching backend files...")

BACKEND_FILES = [
    (
        os.path.join(LOCAL_BASE, "backend", "apps", "orders", "consumers.py"),
        f"{PROJECT_DIR}/backend/apps/orders/consumers.py"
    ),
    (
        os.path.join(LOCAL_BASE, "backend", "apps", "orders", "views.py"),
        f"{PROJECT_DIR}/backend/apps/orders/views.py"
    ),
]

for local, remote in BACKEND_FILES:
    if not os.path.exists(local):
        log(f"  WARNING: Local file not found: {local}")
        continue
    upload(sftp, local, remote)

# ── Перезапускаем backend контейнер ──────────────────────────────────────────
log("=" * 60)
log("STEP 2: Restarting backend container...")
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml restart backend")
log("Waiting 10s for backend to start...")
time.sleep(10)
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml logs backend --tail=20")

# ══════════════════════════════════════════════════════════════════════════════
# ШАГ 3: Пересобираем frontend и обновляем на сервере
# ══════════════════════════════════════════════════════════════════════════════
log("=" * 60)
log("STEP 3: Checking frontend build dist on server...")

# Проверяем где лежит собранный фронт
code, out = run(ssh, f"find {PROJECT_DIR}/frontend -name 'index.html' 2>/dev/null | head -5")
if not out.strip():
    code, out = run(ssh, f"find {PROJECT_DIR} -name 'index.html' 2>/dev/null | head -5")

log(f"Found index.html locations: {out.strip()}")

# Проверяем nginx конфиг чтобы понять откуда раздаётся фронт
code, out = run(ssh, f"cat {PROJECT_DIR}/nginx/*.conf 2>/dev/null || cat /etc/nginx/conf.d/*.conf 2>/dev/null | head -30")

log("=" * 60)
log("STEP 4: Uploading updated frontend source files to server for rebuild...")

# Загрузим изменённые frontend файлы на сервер
FRONTEND_FILES = [
    (
        os.path.join(LOCAL_BASE, "frontend", "src", "modules", "orders", "hooks", "useOrderWebSocket.ts"),
        f"{PROJECT_DIR}/frontend/src/modules/orders/hooks/useOrderWebSocket.ts"
    ),
    (
        os.path.join(LOCAL_BASE, "frontend", "src", "modules", "orders", "pages", "KitchenScreen.tsx"),
        f"{PROJECT_DIR}/frontend/src/modules/orders/pages/KitchenScreen.tsx"
    ),
    (
        os.path.join(LOCAL_BASE, "frontend", "src", "index.css"),
        f"{PROJECT_DIR}/frontend/src/index.css"
    ),
]

# Создаём директории если нужно
for _, remote in FRONTEND_FILES:
    remote_dir = "/".join(remote.split("/")[:-1])
    run(ssh, f"mkdir -p {remote_dir}")

for local, remote in FRONTEND_FILES:
    if not os.path.exists(local):
        log(f"  WARNING: {local} not found")
        continue
    upload(sftp, local, remote)

# Собираем фронт прямо на сервере через docker exec
log("=" * 60)
log("STEP 5: Building frontend inside container...")

# Проверяем есть ли frontend контейнер или собираем через node
code, out = run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml ps --format '{{{{.Service}}}}'")
log(f"Running services: {out.strip()}")

# Запускаем сборку через временный node контейнер
run(ssh,
    f"cd {PROJECT_DIR}/frontend && "
    f"docker run --rm -v {PROJECT_DIR}/frontend:/app -w /app node:20-alpine "
    f"sh -c 'npm install --silent && npm run build'",
    timeout=300
)

# Проверяем результат
run(ssh, f"ls -la {PROJECT_DIR}/frontend/dist/ 2>/dev/null | head -10")

log("=" * 60)
log("STEP 6: Reloading nginx...")
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml exec -T nginx nginx -s reload 2>/dev/null || docker compose -f docker-compose.prod.yml restart nginx")

log("=" * 60)
log("STEP 7: Final status check...")
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml ps")
run(ssh, "curl -s -o /dev/null -w 'HTTP Status: %{http_code}' http://localhost")

sftp.close()
ssh.close()

log("=" * 60)
log("PATCH DEPLOY COMPLETE!")
log("Site: https://restsystem.online")
log("=" * 60)
