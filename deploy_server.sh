#!/bin/bash
# =====================================================
#   RESTOSYSTEM — Full Auto Deploy Script
#   Domain: restsystem.online | IP: 78.17.8.194
#   Run as root on the VPS server
# =====================================================
set -e

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║     RESTOSYSTEM — Auto Deploy v1.0      ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# ── 1. Install Docker ────────────────────────────
echo "▶ [1/6] Installing Docker..."
if ! command -v docker &>/dev/null; then
    apt-get update -qq
    apt-get install -y -qq curl ca-certificates gnupg lsb-release
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/debian/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg 2>/dev/null || \
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg 2>/dev/null
    chmod a+r /etc/apt/keyrings/docker.gpg

    # Detect distro
    DISTRO=$(. /etc/os-release && echo "$ID")
    CODENAME=$(. /etc/os-release && echo "$VERSION_CODENAME")

    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
https://download.docker.com/linux/$DISTRO $CODENAME stable" \
        | tee /etc/apt/sources.list.d/docker.list > /dev/null

    apt-get update -qq
    apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-compose-plugin
    echo "✓ Docker installed"
else
    echo "✓ Docker already installed"
fi

# ── 2. Setup project directory ───────────────────
echo "▶ [2/6] Setting up project..."
mkdir -p /opt/restaurantvkr
cd /opt/restaurantvkr

# ── 3. Create docker-compose.yml ─────────────────
echo "▶ [3/6] Creating configuration files..."

cat > docker-compose.yml << 'COMPOSE_EOF'
services:
  db:
    image: postgres:15
    restart: unless-stopped
    environment:
      POSTGRES_DB: restaurant
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build: ./backend
    restart: unless-stopped
    volumes:
      - media_data:/app/media
      - static_data:/app/static
    expose:
      - "8000"
    env_file: .env
    environment:
      DJANGO_SETTINGS_MODULE: config.settings.prod
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy

  celery:
    build: ./backend
    restart: unless-stopped
    entrypoint: []
    command: celery -A config worker -l info
    volumes:
      - media_data:/app/media
    env_file: .env
    environment:
      DJANGO_SETTINGS_MODULE: config.settings.prod
    depends_on:
      redis:
        condition: service_healthy
      db:
        condition: service_healthy

  celery-beat:
    build: ./backend
    restart: unless-stopped
    entrypoint: []
    command: celery -A config beat -l info
    env_file: .env
    environment:
      DJANGO_SETTINGS_MODULE: config.settings.prod
    depends_on:
      redis:
        condition: service_healthy
      db:
        condition: service_healthy

  frontend:
    build: ./frontend
    restart: unless-stopped
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  postgres_data:
  media_data:
  static_data:
COMPOSE_EOF

# ── 4. Create .env ────────────────────────────────
cat > .env << 'ENV_EOF'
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
ENV_EOF

# ── 5. Extract project files ──────────────────────
echo "▶ [4/6] Extracting project archive..."
if [ -f /root/restaurantvkr_src.tar.gz ]; then
    tar -xzf /root/restaurantvkr_src.tar.gz -C /opt/restaurantvkr
    # Copy configs that we just created (they override the archive)
    echo "✓ Archive extracted"
elif [ -d /root/restaurantvkr ]; then
    cp -r /root/restaurantvkr/. /opt/restaurantvkr/
    echo "✓ Files copied from /root/restaurantvkr"
else
    echo "✗ ERROR: No project files found!"
    echo "  Please upload restaurantvkr_src.tar.gz to /root/ first"
    exit 1
fi

# Override .env with production values
cat > /opt/restaurantvkr/.env << 'ENV_EOF'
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
ENV_EOF

# ── 6. Build & Start ──────────────────────────────
echo "▶ [5/6] Building Docker images (takes 5-10 min)..."
cd /opt/restaurantvkr
docker compose build

echo "▶ [6/6] Starting all services..."
docker compose up -d

echo ""
echo "Waiting for services to start..."
sleep 25

docker compose ps

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║  ✅ DEPLOYMENT COMPLETE!                 ║"
echo "║                                          ║"
echo "║  🌐 http://restsystem.online             ║"
echo "║  🌐 http://78.17.8.194                   ║"
echo "║                                          ║"
echo "║  Useful commands:                        ║"
echo "║  docker compose -f /opt/restaurantvkr/  ║"
echo "║    docker-compose.yml logs -f backend   ║"
echo "╚══════════════════════════════════════════╝"
