#!/usr/bin/env python3
"""Test all finance API endpoints on production"""
import paramiko, sys, io, json
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect("78.17.8.194", username="root", password="cJq543oYEB9COG", timeout=30)

def run(cmd):
    _, stdout, stderr = ssh.exec_command(cmd, timeout=30)
    out = stdout.read().decode('utf-8', errors='replace').strip()
    err = stderr.read().decode('utf-8', errors='replace').strip()
    return out + ("\nERR: " + err if err else "")

# Login first and get cookies
print("=== Logging in ===")
login_cmd = """curl -sSL -X POST https://restsystem.online/api/v1/auth/login/ \
  -H 'Content-Type: application/json' \
  -c /tmp/fin_cookies.txt \
  -d '{"username":"admin","password":"Admin123!"}' \
  -w '\nHTTP: %{http_code}'"""
result = run(login_cmd)
print(result[:200])

# Test each finance endpoint
endpoints = [
    ("Finance Summary", "/finance/summary/"),
    ("P&L Report", "/finance/pl/"),
    ("Salary Report", "/finance/salary/"),
    ("Payments List", "/finance/payments/"),
    ("Expenses List", "/finance/expenses/"),
    ("Discounts List", "/finance/discounts/"),
]

for name, path in endpoints:
    print(f"\n{'='*60}")
    print(f"  {name}: GET {path}")
    print('='*60)
    result = run(f"""curl -sSL https://restsystem.online/api/v1{path} \
      -b /tmp/fin_cookies.txt \
      -w '\nHTTP: %{{http_code}}' 2>&1""")
    # Pretty print if JSON
    lines = result.split('\n')
    http_line = [l for l in lines if l.startswith('HTTP:')]
    json_part = '\n'.join([l for l in lines if not l.startswith('HTTP:')])
    try:
        data = json.loads(json_part)
        print(json.dumps(data, indent=2, ensure_ascii=False)[:500])
    except:
        print(json_part[:500])
    if http_line:
        print(http_line[0])

# Test creating an expense
print(f"\n{'='*60}")
print("  CREATE EXPENSE: POST /finance/expenses/")
print('='*60)
result = run(f"""curl -sSL -X POST https://restsystem.online/api/v1/finance/expenses/ \
  -H 'Content-Type: application/json' \
  -b /tmp/fin_cookies.txt \
  -d '{{"category":"products","amount":"5000.00","description":"Тестовая закупка продуктов","date":"2026-06-02"}}' \
  -w '\nHTTP: %{{http_code}}' 2>&1""")
print(result[:500])

# Test creating a discount
print(f"\n{'='*60}")
print("  CREATE DISCOUNT: POST /finance/discounts/")
print('='*60)
result = run(f"""curl -sSL -X POST https://restsystem.online/api/v1/finance/discounts/ \
  -H 'Content-Type: application/json' \
  -b /tmp/fin_cookies.txt \
  -d '{{"name":"Скидка 10%","type":"percent","value":"10.00","min_order_sum":"500.00","is_active":true}}' \
  -w '\nHTTP: %{{http_code}}' 2>&1""")
print(result[:500])

# Check router config
print(f"\n{'='*60}")
print("  CHECK: Finance URL in Django")
print('='*60)
result = run("""docker exec resto-backend-1 python -c "
from django.urls import reverse
print('summary:', reverse('finance-summary'))
print('pl:', reverse('finance-pl'))
print('salary:', reverse('finance-salary'))
" 2>&1""")
print(result)

# Check frontend routes
print(f"\n{'='*60}")
print("  CHECK: Frontend finance pages served?")
print('='*60)
for page in ['/finance', '/finance/expenses', '/finance/payments', '/finance/salary', '/finance/pl']:
    r = run(f"curl -sSL -o /dev/null -w '%{{http_code}}' https://restsystem.online{page} 2>&1")
    print(f"  {page} → HTTP {r}")

ssh.close()
print(f"\n✅ Finance check complete!")
