#!/usr/bin/env python3
"""Загружает собранный frontend/dist на сервер через SFTP"""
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
LOCAL_DIST = os.path.join(LOCAL_BASE, "frontend", "dist")

def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)

def run(ssh, cmd, timeout=120):
    log(f">>> {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    code = stdout.channel.recv_exit_status()
    if out.strip():
        for line in out.strip().split('\n')[-15:]:
            print(f"    {line}")
    return code, out

def upload_dir(sftp, local_dir, remote_dir):
    """Рекурсивно загружает директорию"""
    try:
        sftp.mkdir(remote_dir)
    except:
        pass
    
    for item in os.listdir(local_dir):
        local_path = os.path.join(local_dir, item)
        remote_path = remote_dir + "/" + item
        if os.path.isdir(local_path):
            upload_dir(sftp, local_path, remote_path)
        else:
            log(f"  Upload: {item}")
            sftp.put(local_path, remote_path)

log(f"Connecting to {HOST}...")
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
sftp = ssh.open_sftp()
log("SSH + SFTP OK")

# Nginx монтирует /opt/resto/frontend/dist как read-only volume
# Поэтому нужно остановить nginx, обновить файлы, запустить заново
log("=" * 60)
log("STEP 1: Stop nginx to unmount volume...")
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml stop nginx")

log("=" * 60)
log("STEP 2: Clean old dist on server...")
run(ssh, f"rm -rf {PROJECT_DIR}/frontend/dist")
run(ssh, f"mkdir -p {PROJECT_DIR}/frontend/dist/assets")

log("=" * 60)
log(f"STEP 3: Uploading new dist from {LOCAL_DIST}...")
if not os.path.exists(LOCAL_DIST):
    log(f"ERROR: {LOCAL_DIST} not found! Run npm run build first.")
    sys.exit(1)

upload_dir(sftp, LOCAL_DIST, f"{PROJECT_DIR}/frontend/dist")

log("=" * 60)
log("STEP 4: Set permissions...")
run(ssh, f"chmod -R 755 {PROJECT_DIR}/frontend/dist")
run(ssh, f"ls -la {PROJECT_DIR}/frontend/dist/assets/")

log("=" * 60)
log("STEP 5: Start nginx...")
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml start nginx")
time.sleep(5)

log("=" * 60)
log("STEP 6: Verify...")
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml ps")
code, out = run(ssh, "curl -s -o /dev/null -w '%{http_code}' http://localhost/")
log(f"HTTP response: {out.strip()}")

# Проверяем что новый JS файл отдаётся
run(ssh, "curl -s http://localhost/ | grep -o 'index-[A-Za-z0-9_-]*\\.js'")

sftp.close()
ssh.close()

log("=" * 60)
log("DEPLOY COMPLETE!")
log("Site: https://restsystem.online")
