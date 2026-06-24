#!/usr/bin/env python3
"""Create users on the server"""
import paramiko
import sys, io, time

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)

def ssh_exec(ssh, cmd, timeout=60):
    log(f">>> {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    exit_code = stdout.channel.recv_exit_status()
    if out.strip():
        for line in out.strip().split('\n'):
            try:
                print(f"    {line}", flush=True)
            except:
                pass
    return exit_code, out

log("Connecting to server...")
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect("78.17.8.194", username="root", password="cJq543oYEB9COG", timeout=30)
log("Connected!")

# Run seed_staff.py inside the backend container
log("Creating users (admin, waiter, cook)...")
ssh_exec(ssh, 'docker exec resto-backend-1 python seed_staff.py')

# Also run seed_menu.py if it exists
log("Seeding menu data...")
ssh_exec(ssh, 'docker exec resto-backend-1 python seed_menu.py 2>/dev/null || echo "No seed_menu.py"')

log("")
log("=" * 50)
log("USERS CREATED:")
log("  admin   / admin        (администратор)")
log("  waiter1 / password123  (официант)")
log("  cook1   / password123  (повар)")
log("=" * 50)

ssh.close()
