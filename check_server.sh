#!/bin/bash
# =====================================================
#   RESTOSYSTEM — Server Status Check Script
# =====================================================

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m' # No Color

OK="${GREEN}✓${NC}"
FAIL="${RED}✗${NC}"
WARN="${YELLOW}!${NC}"

echo ""
echo -e "${BOLD}${CYAN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}${CYAN}║     RESTOSYSTEM — Server Status Check        ║${NC}"
echo -e "${BOLD}${CYAN}╚══════════════════════════════════════════════╝${NC}"
echo ""

# ── 1. SYSTEM INFO ───────────────────────────────
echo -e "${BOLD}▶ [1] SYSTEM INFO${NC}"
echo -e "   OS:      $(. /etc/os-release && echo "$NAME $VERSION_ID")"
echo -e "   Kernel:  $(uname -r)"
echo -e "   Uptime:  $(uptime -p 2>/dev/null || uptime)"
echo -e "   Disk:    $(df -h / | awk 'NR==2 {print $3 " used / " $2 " total (" $5 " full)"}')"
echo -e "   RAM:     $(free -m | awk 'NR==2 {printf "%dMB used / %dMB total", $3, $2}')"
echo ""

# ── 2. DOCKER ─────────────────────────────────────
echo -e "${BOLD}▶ [2] DOCKER${NC}"
if command -v docker &>/dev/null; then
    echo -e "   ${OK} Docker installed: $(docker --version)"
    if docker info &>/dev/null; then
        echo -e "   ${OK} Docker daemon running"
    else
        echo -e "   ${FAIL} Docker daemon NOT running → run: systemctl start docker"
    fi
else
    echo -e "   ${FAIL} Docker NOT installed"
    echo -e "   ${YELLOW}   → fix: curl -fsSL https://get.docker.com | sh${NC}"
fi

if docker compose version &>/dev/null 2>&1; then
    echo -e "   ${OK} Docker Compose: $(docker compose version --short 2>/dev/null || docker compose version)"
else
    echo -e "   ${FAIL} Docker Compose plugin NOT installed"
fi
echo ""

# ── 3. PROJECT FILES ──────────────────────────────
echo -e "${BOLD}▶ [3] PROJECT FILES${NC}"

PROJECT_DIR=""
for dir in /opt/restaurantvkr /root/restaurantvkr /home/restaurantvkr; do
    if [ -d "$dir" ]; then
        PROJECT_DIR="$dir"
        break
    fi
done

if [ -n "$PROJECT_DIR" ]; then
    echo -e "   ${OK} Project directory: ${PROJECT_DIR}"

    # Check key files
    for f in "docker-compose.yml" ".env" "backend/Dockerfile" "frontend/Dockerfile" "backend/entrypoint.sh" "frontend/nginx.conf"; do
        if [ -f "${PROJECT_DIR}/${f}" ]; then
            echo -e "   ${OK} ${f}"
        else
            echo -e "   ${FAIL} ${f} — MISSING"
        fi
    done

    # Check backend apps
    echo -e "   ${BLUE}   Backend apps:${NC}"
    for app in menu orders staff finance analytics; do
        if [ -d "${PROJECT_DIR}/backend/apps/${app}" ]; then
            echo -e "   ${OK}   apps/${app}"
        else
            echo -e "   ${FAIL}   apps/${app} — MISSING"
        fi
    done
else
    echo -e "   ${FAIL} Project directory NOT found"
    echo -e "   ${YELLOW}   Checked: /opt/restaurantvkr, /root/restaurantvkr${NC}"
fi

# Check archive
if [ -f /root/restaurantvkr_src.tar.gz ]; then
    SIZE=$(du -h /root/restaurantvkr_src.tar.gz | cut -f1)
    echo -e "   ${OK} Archive found: /root/restaurantvkr_src.tar.gz (${SIZE})"
else
    echo -e "   ${WARN} Archive /root/restaurantvkr_src.tar.gz not found"
fi
echo ""

# ── 4. CONTAINERS ────────────────────────────────
echo -e "${BOLD}▶ [4] DOCKER CONTAINERS${NC}"
if command -v docker &>/dev/null && docker info &>/dev/null 2>&1; then
    CONTAINERS=$(docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null)
    if [ -n "$CONTAINERS" ]; then
        echo "$CONTAINERS" | head -20 | while IFS= read -r line; do
            if echo "$line" | grep -q "Up"; then
                echo -e "   ${OK} $line"
            elif echo "$line" | grep -q "NAME"; then
                echo -e "   ${BLUE}   $line${NC}"
            else
                echo -e "   ${FAIL} $line"
            fi
        done
    else
        echo -e "   ${WARN} No containers found (not started yet)"
    fi

    # Docker compose status if project exists
    if [ -n "$PROJECT_DIR" ] && [ -f "${PROJECT_DIR}/docker-compose.yml" ]; then
        echo ""
        echo -e "   ${BLUE}   Docker Compose status:${NC}"
        cd "$PROJECT_DIR" && docker compose ps 2>/dev/null | while IFS= read -r line; do
            echo "   $line"
        done
    fi
else
    echo -e "   ${WARN} Cannot check containers (Docker not running)"
fi
echo ""

# ── 5. PORTS ─────────────────────────────────────
echo -e "${BOLD}▶ [5] NETWORK PORTS${NC}"
for port in 80 443 8000 5432 6379; do
    if ss -tlnp 2>/dev/null | grep -q ":${port} " || netstat -tlnp 2>/dev/null | grep -q ":${port} "; then
        PROCESS=$(ss -tlnp 2>/dev/null | grep ":${port} " | awk '{print $NF}' | head -1)
        echo -e "   ${OK} Port ${port} is OPEN ${BLUE}(${PROCESS})${NC}"
    else
        if [ "$port" = "80" ]; then
            echo -e "   ${FAIL} Port ${port} is CLOSED — nginx not running!"
        elif [ "$port" = "8000" ]; then
            echo -e "   ${WARN} Port ${port} is CLOSED — backend not running"
        else
            echo -e "   ${WARN} Port ${port} is CLOSED"
        fi
    fi
done
echo ""

# ── 6. CONNECTIVITY ──────────────────────────────
echo -e "${BOLD}▶ [6] CONNECTIVITY${NC}"
# Check internet
if curl -s --connect-timeout 5 https://google.com -o /dev/null; then
    echo -e "   ${OK} Internet access: OK"
else
    echo -e "   ${FAIL} No internet access!"
fi

# Check domain points to this server
MY_IP=$(curl -s --connect-timeout 5 https://api.ipify.org 2>/dev/null || curl -s --connect-timeout 5 http://ifconfig.me 2>/dev/null)
DOMAIN_IP=$(getent hosts restsystem.online 2>/dev/null | awk '{print $1}' | head -1)

echo -e "   Server IP:  ${MY_IP:-unknown}"
echo -e "   Domain IP:  ${DOMAIN_IP:-cannot resolve}"

if [ -n "$MY_IP" ] && [ -n "$DOMAIN_IP" ] && [ "$MY_IP" = "$DOMAIN_IP" ]; then
    echo -e "   ${OK} Domain restsystem.online → ${MY_IP} (CORRECT)"
else
    echo -e "   ${WARN} Domain DNS may not be pointing to this server"
fi

# Check if site responds
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 5 http://localhost 2>/dev/null)
if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "301" ] || [ "$HTTP_CODE" = "302" ]; then
    echo -e "   ${OK} HTTP localhost → responds with code ${HTTP_CODE}"
else
    echo -e "   ${WARN} HTTP localhost → no response (code: ${HTTP_CODE:-timeout})"
fi
echo ""

# ── 7. RECENT LOGS ────────────────────────────────
if [ -n "$PROJECT_DIR" ] && [ -f "${PROJECT_DIR}/docker-compose.yml" ]; then
    echo -e "${BOLD}▶ [7] RECENT LOGS (backend, last 10 lines)${NC}"
    cd "$PROJECT_DIR"
    BACKEND_LOGS=$(docker compose logs backend --tail=10 2>/dev/null)
    if [ -n "$BACKEND_LOGS" ]; then
        echo "$BACKEND_LOGS" | while IFS= read -r line; do
            echo "   $line"
        done
    else
        echo -e "   ${WARN} No backend logs (container not started)"
    fi
    echo ""
fi

# ── SUMMARY ───────────────────────────────────────
echo -e "${BOLD}${CYAN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}${CYAN}║                   SUMMARY                   ║${NC}"
echo -e "${BOLD}${CYAN}╚══════════════════════════════════════════════╝${NC}"

DOCKER_OK=false
PROJECT_OK=false
RUNNING_OK=false
PORT80_OK=false

command -v docker &>/dev/null && docker info &>/dev/null && DOCKER_OK=true
[ -n "$PROJECT_DIR" ] && [ -f "${PROJECT_DIR}/docker-compose.yml" ] && PROJECT_OK=true
(ss -tlnp 2>/dev/null | grep -q ":80 " || netstat -tlnp 2>/dev/null | grep -q ":80 ") && PORT80_OK=true
docker ps 2>/dev/null | grep -q "Up" && RUNNING_OK=true

if $DOCKER_OK; then
    echo -e "   ${OK} Docker          — installed & running"
else
    echo -e "   ${FAIL} Docker          — NOT ready"
    echo -e "      ${YELLOW}→ Run: curl -fsSL https://get.docker.com | sh${NC}"
fi

if $PROJECT_OK; then
    echo -e "   ${OK} Project files   — found at ${PROJECT_DIR}"
else
    echo -e "   ${FAIL} Project files   — not found"
    if [ -f /root/restaurantvkr_src.tar.gz ]; then
        echo -e "      ${YELLOW}→ Run: mkdir -p /opt/restaurantvkr && tar -xzf /root/restaurantvkr_src.tar.gz -C /opt/restaurantvkr${NC}"
    else
        echo -e "      ${YELLOW}→ Upload restaurantvkr_src.tar.gz to /root/ first${NC}"
    fi
fi

if $RUNNING_OK; then
    echo -e "   ${OK} Containers      — running"
else
    echo -e "   ${FAIL} Containers      — NOT running"
    if $PROJECT_OK; then
        echo -e "      ${YELLOW}→ Run: cd ${PROJECT_DIR} && docker compose up -d --build${NC}"
    fi
fi

if $PORT80_OK; then
    echo -e "   ${OK} Port 80         — open (site accessible)"
else
    echo -e "   ${FAIL} Port 80         — closed (site not accessible)"
fi

echo ""

if $DOCKER_OK && $PROJECT_OK && $RUNNING_OK && $PORT80_OK; then
    echo -e "${GREEN}${BOLD}   🎉 EVERYTHING IS RUNNING!${NC}"
    echo -e "${GREEN}   Visit: http://restsystem.online${NC}"
elif ! $DOCKER_OK; then
    echo -e "${RED}${BOLD}   STAGE 1: Install Docker first${NC}"
elif ! $PROJECT_OK; then
    echo -e "${YELLOW}${BOLD}   STAGE 2: Need to upload & extract project files${NC}"
elif ! $RUNNING_OK; then
    echo -e "${YELLOW}${BOLD}   STAGE 3: Need to run docker compose up --build${NC}"
else
    echo -e "${YELLOW}${BOLD}   STAGE 4: Almost ready — check logs above${NC}"
fi

echo ""
