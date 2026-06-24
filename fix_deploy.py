#!/usr/bin/env python3
"""Quick fix: create .env on server and restart"""
import paramiko
import sys
import io
import time

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
USER = "root"
PASSWORD = "cJq543oYEB9COG"
PROJECT_DIR = "/opt/resto"

def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)

def ssh_exec(ssh, cmd, timeout=120):
    log(f">>> {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    exit_code = stdout.channel.recv_exit_status()
    if out.strip():
        for line in out.strip().split('\n')[-30:]:
            try:
                print(f"    {line}", flush=True)
            except:
                pass
    return exit_code, out

log("Connecting...")
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
log("Connected!")

# Create .env file (for docker-compose variable substitution)
log("Creating .env for docker-compose substitution...")
ssh_exec(ssh, f"""cat > {PROJECT_DIR}/.env << 'EOF'
DB_PASSWORD=RestoDB_X9kmP2q
EOF""")

# Also ensure .env.prod has all values
log("Updating .env.prod...")
ssh_exec(ssh, f"""cat > {PROJECT_DIR}/.env.prod << 'EOF'
SECRET_KEY=Xk9mP2qL7vR4nWzA8sT1jY6hE3cB5uN0dF9gJ2kM8pQrE
DEBUG=False
ALLOWED_HOSTS=restsystem.online,www.restsystem.online,78.17.8.194,localhost,backend
DB_NAME=restaurant
DB_USER=postgres
DB_PASSWORD=RestoDB_X9kmP2q
DB_HOST=db
DB_PORT=5432
REDIS_URL=redis://redis:6379/0
JWT_ACCESS_TOKEN_LIFETIME_MINUTES=30
JWT_REFRESH_TOKEN_LIFETIME_DAYS=7
JWT_COOKIE_SECURE=False
CORS_ALLOWED_ORIGINS=http://restsystem.online,http://www.restsystem.online,http://78.17.8.194
CELERY_BROKER_URL=redis://redis:6379/0
CELERY_RESULT_BACKEND=redis://redis:6379/0
EOF""")

# Restart everything
log("Stopping containers...")
ssh_exec(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml down")

log("Starting containers...")
ssh_exec(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml up -d")

log("Waiting 30s for services...")
time.sleep(30)

log("Checking status...")
ssh_exec(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml ps")

log("Backend logs:")
ssh_exec(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml logs backend --tail=20")

log("Testing HTTP...")
ssh_exec(ssh, "curl -s -o /dev/null -w '%{http_code}' http://localhost")

log("DONE!")
ssh.close()
