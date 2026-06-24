#!/usr/bin/env python3
import paramiko
import time
import sys
import io

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
USER = "root"
PASSWORD = "cJq543oYEB9COG"
PROJECT_DIR = "/opt/resto"

def run(ssh, cmd, timeout=60):
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    code = stdout.channel.recv_exit_status()
    print(f"[{code}] {cmd}")
    if out.strip():
        for line in out.strip().split('\n')[-20:]:
            print(f"    {line}")
    return code, out

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
print("SSH OK")

run(ssh, f"ls {PROJECT_DIR}/")
run(ssh, f"ls {PROJECT_DIR}/backend/apps/orders/ 2>/dev/null || echo NOT_FOUND")
run(ssh, f"ls {PROJECT_DIR}/frontend/src/modules/orders/ 2>/dev/null || echo NOT_FOUND")
run(ssh, 'docker ps --format "{{.Names}}\t{{.Status}}"')

ssh.close()
print("DONE")
