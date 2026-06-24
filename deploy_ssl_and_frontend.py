#!/usr/bin/env python3
"""
SSL Setup + Full Deploy Script
1. Устанавливает certbot на сервере
2. Получает SSL-сертификат Let's Encrypt для restsystem.online
3. Обновляет nginx конфиг для HTTPS
4. Пересобирает фронт и деплоит всё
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
DOMAIN = "restsystem.online"
EMAIL = "admin@restsystem.online"
LOCAL_BASE = os.path.dirname(os.path.abspath(__file__))

def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)

def run(ssh, cmd, timeout=120):
    log(f">>> {cmd[:120]}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    code = stdout.channel.recv_exit_status()
    if out.strip():
        for line in out.strip().split('\n')[-20:]:
            print(f"    {line}")
    if err.strip() and code != 0:
        for line in err.strip().split('\n')[-5:]:
            print(f"    [ERR] {line}")
    return code, out

def upload(sftp, local_path, remote_path):
    log(f"Upload: {os.path.basename(local_path)} -> {remote_path}")
    sftp.put(local_path, remote_path)

log(f"Connecting to {HOST}...")
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
sftp = ssh.open_sftp()
log("SSH OK")

# ══════════════════════════════════════════════════════════════════════════════
# ШАГ 1: Собираем новый frontend dist локально
# ══════════════════════════════════════════════════════════════════════════════
log("=" * 60)
log("STEP 1: Building frontend locally... (run npm run build first!)")
log("Checking if dist exists...")
local_dist = os.path.join(LOCAL_BASE, "frontend", "dist")
if not os.path.exists(local_dist):
    log("ERROR: frontend/dist not found! Run: cd frontend && npm run build")
    sys.exit(1)

dist_js = [f for f in os.listdir(os.path.join(local_dist, "assets")) if f.endswith('.js')]
log(f"Found dist: {dist_js}")

# ══════════════════════════════════════════════════════════════════════════════
# ШАГ 2: SSL через certbot (standalone)
# ══════════════════════════════════════════════════════════════════════════════
log("=" * 60)
log("STEP 2: Installing certbot and getting SSL certificate...")

# Останавливаем nginx чтобы освободить порт 80
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml stop nginx")
time.sleep(3)

# Устанавливаем certbot
run(ssh, "apt-get update -qq && apt-get install -y certbot 2>&1 | tail -5", timeout=120)

# Проверяем не истёк ли сертификат уже
code, out = run(ssh, f"ls /etc/letsencrypt/live/{DOMAIN}/ 2>/dev/null && echo EXISTS || echo NOTFOUND")
cert_exists = "EXISTS" in out

if cert_exists:
    log("Certificate already exists! Renewing...")
    run(ssh, f"certbot renew --standalone --quiet", timeout=120)
else:
    log(f"Getting new certificate for {DOMAIN}...")
    code, out = run(ssh,
        f"certbot certonly --standalone "
        f"--non-interactive "
        f"--agree-tos "
        f"--email {EMAIL} "
        f"-d {DOMAIN} "
        f"-d www.{DOMAIN} "
        f"--preferred-challenges http",
        timeout=180
    )
    if code != 0:
        log(f"WARNING: certbot failed with code {code}. Trying without www...")
        run(ssh,
            f"certbot certonly --standalone "
            f"--non-interactive "
            f"--agree-tos "
            f"--email {EMAIL} "
            f"-d {DOMAIN} "
            f"--preferred-challenges http",
            timeout=180
        )

# Проверяем что сертификат получен
run(ssh, f"ls -la /etc/letsencrypt/live/{DOMAIN}/ 2>/dev/null || echo 'CERT NOT FOUND'")

# ══════════════════════════════════════════════════════════════════════════════
# ШАГ 3: Пишем новый nginx.conf с SSL
# ══════════════════════════════════════════════════════════════════════════════
log("=" * 60)
log("STEP 3: Writing new nginx config with SSL...")

NGINX_SSL_CONF = f"""upstream backend {{
    server backend:8000;
}}

map $http_upgrade $connection_upgrade {{
    default upgrade;
    ''      close;
}}

# HTTP -> HTTPS redirect
server {{
    listen 80;
    server_name {DOMAIN} www.{DOMAIN};

    # Allow Let's Encrypt ACME challenges
    location /.well-known/acme-challenge/ {{
        root /var/www/certbot;
    }}

    location / {{
        return 301 https://$host$request_uri;
    }}
}}

# HTTPS server
server {{
    listen 443 ssl;
    http2 on;
    server_name {DOMAIN} www.{DOMAIN};
    client_max_body_size 10M;

    ssl_certificate     /etc/letsencrypt/live/{DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/{DOMAIN}/privkey.pem;
    ssl_session_cache   shared:SSL:10m;
    ssl_session_timeout 10m;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_ciphers         HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;
    gzip_min_length 1000;
    gzip_comp_level 6;

    # WebSocket -> Django Channels
    location /ws/ {{
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 86400;
    }}

    # API -> Django backend
    location /api/ {{
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }}

    # Django admin
    location /admin/ {{
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }}

    # Static files
    location /static/ {{
        alias /app/static/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }}

    # Media files
    location /media/ {{
        alias /app/media/;
        expires 7d;
    }}

    # Frontend assets (hashed filenames — cache forever)
    location /assets/ {{
        root /usr/share/nginx/html;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }}

    # SPA fallback
    location / {{
        root /usr/share/nginx/html;
        try_files $uri $uri/ /index.html;
        expires -1;
        add_header Cache-Control "no-store, no-cache, must-revalidate";
    }}
}}
"""

# Записываем конфиг
run(ssh, f"cat > {PROJECT_DIR}/nginx/nginx.conf << 'NGINXEOF'\n{NGINX_SSL_CONF}\nNGINXEOF")

# Также обновляем docker-compose для порта 443 и монтирования сертификатов
DOCKER_COMPOSE_PATCH = f"""
cd {PROJECT_DIR} && python3 -c "
import yaml

with open('docker-compose.prod.yml', 'r') as f:
    dc = yaml.safe_load(f)

nginx = dc['services']['nginx']

# Add port 443
ports = nginx.get('ports', [])
if '443:443' not in ports:
    ports.append('443:443')
nginx['ports'] = ports

# Add letsencrypt volume mount
vols = nginx.get('volumes', [])
cert_mount = '/etc/letsencrypt:/etc/letsencrypt:ro'
if cert_mount not in vols:
    vols.append(cert_mount)
nginx['volumes'] = vols

with open('docker-compose.prod.yml', 'w') as f:
    yaml.dump(dc, f, default_flow_style=False, allow_unicode=True)

print('docker-compose.prod.yml updated')
"
"""
run(ssh, DOCKER_COMPOSE_PATCH)

# Показываем итог docker-compose
run(ssh, f"cat {PROJECT_DIR}/docker-compose.prod.yml")

# ══════════════════════════════════════════════════════════════════════════════
# ШАГ 4: Обновляем .env.prod - добавляем CORS для HTTPS
# ══════════════════════════════════════════════════════════════════════════════
log("=" * 60)
log("STEP 4: Updating CORS settings for HTTPS...")
run(ssh, f"""sed -i 's|CORS_ALLOWED_ORIGINS=.*|CORS_ALLOWED_ORIGINS=https://{DOMAIN},https://www.{DOMAIN},http://{DOMAIN},http://www.{DOMAIN}|' {PROJECT_DIR}/.env.prod""")
run(ssh, f"grep CORS {PROJECT_DIR}/.env.prod")

# ══════════════════════════════════════════════════════════════════════════════
# ШАГ 5: Загружаем новый dist
# ══════════════════════════════════════════════════════════════════════════════
log("=" * 60)
log("STEP 5: Uploading new frontend dist...")

def upload_dir_recursive(sftp, local_dir, remote_dir):
    try:
        sftp.mkdir(remote_dir)
    except:
        pass
    for item in os.listdir(local_dir):
        lp = os.path.join(local_dir, item)
        rp = remote_dir + "/" + item
        if os.path.isdir(lp):
            upload_dir_recursive(sftp, lp, rp)
        else:
            log(f"  {item}")
            sftp.put(lp, rp)

run(ssh, f"rm -rf {PROJECT_DIR}/frontend/dist && mkdir -p {PROJECT_DIR}/frontend/dist/assets")
upload_dir_recursive(sftp, local_dist, f"{PROJECT_DIR}/frontend/dist")
run(ssh, f"chmod -R 755 {PROJECT_DIR}/frontend/dist")

# ══════════════════════════════════════════════════════════════════════════════
# ШАГ 6: Пересобираем и запускаем все контейнеры
# ══════════════════════════════════════════════════════════════════════════════
log("=" * 60)
log("STEP 6: Restarting all containers...")
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml up -d --force-recreate nginx", timeout=60)
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml restart backend")
time.sleep(15)

log("=" * 60)
log("STEP 7: Final check...")
run(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml ps")

code, out = run(ssh, f"curl -sk -o /dev/null -w '%{{http_code}}' https://{DOMAIN}/")
log(f"HTTPS Status: {out.strip()}")

code, out = run(ssh, f"curl -s -o /dev/null -w '%{{http_code}}' http://{DOMAIN}/")
log(f"HTTP (should redirect): {out.strip()}")

sftp.close()
ssh.close()

log("=" * 60)
log("ALL DONE!")
log(f"HTTPS: https://{DOMAIN}")
log("=" * 60)
