#!/usr/bin/env python3
"""Quick check: server status, containers, and login test"""
import paramiko, sys, io, time
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
USER = "root"
PASSWORD = "cJq543oYEB9COG"

def run(ssh, cmd):
    print(f"\n>>> {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=30)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    if out.strip(): print(out.strip())
    if err.strip(): print(f"STDERR: {err.strip()}")
    return out

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
print(f"[{time.strftime('%H:%M:%S')}] Connecting to {HOST}...")
ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
print("Connected!")

# 1. Check containers
run(ssh, "cd /opt/resto && docker compose -f docker-compose.prod.yml ps 2>&1 | head -20")

# 2. Check nginx config (is SSL configured on server?)
run(ssh, "docker exec resto-nginx-1 cat /etc/nginx/conf.d/default.conf 2>&1 | head -30")

# 3. Check if site responds
run(ssh, "curl -sSL -o /dev/null -w '%{http_code} %{redirect_url}' http://localhost 2>&1")
run(ssh, "curl -sSL -o /dev/null -w '%{http_code}' https://restsystem.online 2>&1 || echo 'HTTPS not available'")

# 4. Test login API
run(ssh, """curl -sS -X POST http://localhost/api/v1/auth/login/ -H 'Content-Type: application/json' -d '{"username":"admin","password":"Admin123!"}' -w '\nHTTP: %{http_code}' 2>&1""")

# 5. Backend logs (last 15 lines)
run(ssh, "cd /opt/resto && docker compose -f docker-compose.prod.yml logs backend --tail=15 2>&1 | tail -15")

# 6. Check SSL cert on server
run(ssh, "ls -la /etc/letsencrypt/live/restsystem.online/ 2>&1 || echo 'No SSL cert found'")

# 7. Check what frontend dist has
run(ssh, "ls -la /opt/resto/frontend/dist/ 2>&1 | head -10")

# 8. Check .env.prod
run(ssh, "cat /opt/resto/.env.prod 2>&1 | head -5")

ssh.close()
print(f"\n[{time.strftime('%H:%M:%S')}] Done!")
