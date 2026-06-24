#!/usr/bin/env python3
"""Check what baseURL the frontend JS is using"""
import paramiko, sys, io, time
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect("78.17.8.194", username="root", password="cJq543oYEB9COG", timeout=30)

def run(cmd):
    print(f"\n>>> {cmd}")
    _, stdout, stderr = ssh.exec_command(cmd, timeout=30)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    if out.strip(): print(out.strip())
    if err.strip(): print(f"ERR: {err.strip()}")
    return out

print("=== TEST 1: HTTPS login from outside ===")
run("""curl -sSL -X POST https://restsystem.online/api/v1/auth/login/ \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://restsystem.online' \
  -w '\nHTTP_CODE: %{http_code}' \
  -d '{"username":"admin","password":"Admin123!"}' 2>&1""")

print("\n=== TEST 2: What JS file is served? ===")
run("ls -la /opt/resto/frontend/dist/assets/*.js 2>&1")

print("\n=== TEST 3: Find baseURL pattern in JS ===")
run("""grep -oE '(baseURL|VITE_API)[^,}]*' /opt/resto/frontend/dist/assets/index-*.js 2>&1 | head -10""")

print("\n=== TEST 4: Find /api/v1 in JS (how API calls are made) ===")
run("""grep -oE '["\x27]/api/v1["\x27]' /opt/resto/frontend/dist/assets/index-*.js 2>&1 | head -5""")
run("""grep -c 'api/v1' /opt/resto/frontend/dist/assets/index-*.js 2>&1""")

print("\n=== TEST 5: Find http or https in JS baseURL ===")
run("""grep -oE 'http[s]?://[^"]*api' /opt/resto/frontend/dist/assets/index-*.js 2>&1 | head -5""")

print("\n=== TEST 6: Full login + cookie test ===")
run("""curl -sSL -X POST https://restsystem.online/api/v1/auth/login/ \
  -H 'Content-Type: application/json' \
  -c - \
  -d '{"username":"admin","password":"Admin123!"}' 2>&1""")

print("\n=== TEST 7: Check /staff/me/ with cookies ===")
run("""curl -sSL -X POST https://restsystem.online/api/v1/auth/login/ \
  -H 'Content-Type: application/json' \
  -c /tmp/cookies.txt \
  -d '{"username":"admin","password":"Admin123!"}' > /dev/null 2>&1 && \
  curl -sSL https://restsystem.online/api/v1/staff/me/ -b /tmp/cookies.txt 2>&1""")

print("\n=== TEST 8: Backend container prod.py on server ===")
run("""docker exec resto-backend-1 cat /app/config/settings/prod.py 2>&1""")

ssh.close()
print("\nDone!")
