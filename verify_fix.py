#!/usr/bin/env python3
"""Final verification after deploy"""
import paramiko, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect("78.17.8.194", username="root", password="cJq543oYEB9COG", timeout=30)

def run(cmd):
    _, stdout, stderr = ssh.exec_command(cmd, timeout=30)
    out = stdout.read().decode('utf-8', errors='replace').strip()
    err = stderr.read().decode('utf-8', errors='replace').strip()
    return out + ("\n" + err if err else "")

# 1. Check new JS file
print("1. JS file on server:")
print(run("ls -la /opt/resto/frontend/dist/assets/*.js"))

# 2. Verify baseURL is now relative
print("\n2. baseURL in new JS:")
print(run("grep -oE '(baseURL|VITE_API)[^,}]*' /opt/resto/frontend/dist/assets/index-*.js | head -10"))

# 3. Check if http:// is gone from API URL
print("\n3. Any http:// API references left?")
result = run("grep -oE 'http://[^\"]*api' /opt/resto/frontend/dist/assets/index-*.js | head -5")
if result:
    print(f"  PROBLEM: {result}")
else:
    print("  ✅ No http:// API references — all clean!")

# 4. Test login via HTTPS
print("\n4. Login test via HTTPS:")
print(run("""curl -sSL -X POST https://restsystem.online/api/v1/auth/login/ \
  -H 'Content-Type: application/json' \
  -H 'Origin: https://restsystem.online' \
  -w '\nHTTP: %{http_code}' \
  -d '{"username":"admin","password":"Admin123!"}' 2>&1"""))

# 5. Site loads?
print("\n5. Site HTTPS test:")
print(run("curl -sSL -o /dev/null -w 'HTTP: %{http_code}' https://restsystem.online 2>&1"))

# 6. New JS served via HTTPS?
print("\n6. Checking served JS filename via HTTPS:")
print(run("curl -sSL https://restsystem.online/ 2>&1 | grep -oP 'index-[A-Za-z0-9_-]+\\.js'"))

ssh.close()
print("\n✅ All checks done!")
