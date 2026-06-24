#!/usr/bin/env python3
"""Check server logs for WebSocket/order issues"""
import paramiko, sys, io, time
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)

def ssh_exec(ssh, cmd, timeout=30):
    log(f">>> {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    exit_code = stdout.channel.recv_exit_status()
    if out.strip():
        for line in out.strip().split('\n')[-40:]:
            try:
                print(f"    {line}", flush=True)
            except:
                pass
    return exit_code, out

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect("78.17.8.194", username="root", password="cJq543oYEB9COG", timeout=30)
log("Connected!")

log("=== BACKEND LOGS (last 30) ===")
ssh_exec(ssh, "cd /opt/resto && docker compose -f docker-compose.prod.yml logs backend --tail=30")

log("\n=== NGINX LOGS (last 15) ===")
ssh_exec(ssh, "cd /opt/resto && docker compose -f docker-compose.prod.yml logs nginx --tail=15")

log("\n=== ALL CONTAINERS STATUS ===")
ssh_exec(ssh, "cd /opt/resto && docker compose -f docker-compose.prod.yml ps")

log("\n=== TEST WEBSOCKET ENDPOINT ===")
ssh_exec(ssh, "curl -s -o /dev/null -w '%{http_code}' -H 'Upgrade: websocket' -H 'Connection: Upgrade' http://localhost/ws/orders/")

log("\n=== TEST API ORDERS ===")
ssh_exec(ssh, "curl -s -o /dev/null -w '%{http_code}' http://localhost/api/v1/orders/")

ssh.close()
