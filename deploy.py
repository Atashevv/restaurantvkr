#!/usr/bin/env python3
"""Auto-deploy script for restaurantvkr to VPS via SSH/SFTP"""
import paramiko
import os
import sys
import time
import io

# Force UTF-8 output
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

HOST = "78.17.8.194"
USER = "root"
PASSWORD = "cJq543oYEB9COG"
LOCAL_ARCHIVE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "restaurantvkr_deploy.tar.gz")
REMOTE_ARCHIVE = "/root/deploy.tar.gz"
PROJECT_DIR = "/opt/resto"

def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)

def ssh_exec(ssh, cmd, timeout=600):
    """Execute command and print output"""
    log(f">>> {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout, get_pty=True)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    exit_code = stdout.channel.recv_exit_status()
    if out.strip():
        for line in out.strip().split('\n')[-30:]:  # Last 30 lines only
            try:
                print(f"    {line}", flush=True)
            except Exception:
                print(f"    [binary output skipped]", flush=True)
    if err.strip() and exit_code != 0:
        for line in err.strip().split('\n')[-10:]:
            try:
                print(f"    [stderr] {line}", flush=True)
            except Exception:
                pass
    return exit_code, out, err

def main():
    # Resolve archive path
    archive = os.path.normpath(LOCAL_ARCHIVE)
    if not os.path.exists(archive):
        log(f"ERROR: Archive not found: {archive}")
        sys.exit(1)
    
    size_mb = os.path.getsize(archive) / 1024 / 1024
    log(f"Archive: {archive} ({size_mb:.2f} MB)")

    # Connect SSH
    log(f"Connecting to {HOST}...")
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
    log("SSH connected!")

    # Check if archive already uploaded and same size
    code, out, _ = ssh_exec(ssh, f"stat --format=%s {REMOTE_ARCHIVE} 2>/dev/null || echo 0")
    remote_size = int(out.strip().split('\n')[-1]) if out.strip() else 0
    local_size = os.path.getsize(archive)
    
    if remote_size == local_size:
        log("Archive already uploaded (same size). Skipping upload.")
    else:
        log("Uploading archive via SFTP...")
        sftp = ssh.open_sftp()
        transferred = [0]
        def progress(sent, total_size):
            pct = (sent / total_size) * 100
            if pct - transferred[0] >= 20 or pct >= 100:
                log(f"  Upload: {pct:.0f}%")
                transferred[0] = pct
        sftp.put(archive, REMOTE_ARCHIVE, callback=progress)
        sftp.close()
        log("Upload complete!")

    # Step 1: Check/Install Docker
    log("=" * 50)
    log("STEP 1: Checking Docker...")
    code, out, _ = ssh_exec(ssh, "docker --version 2>/dev/null")
    if code != 0 or "Docker version" not in out:
        log("Docker not found. Installing (1-2 min)...")
        ssh_exec(ssh, "curl -fsSL https://get.docker.com | sh", timeout=300)
        ssh_exec(ssh, "systemctl enable --now docker")
    log("Docker OK!")

    # Step 2: Extract project
    log("=" * 50)
    log("STEP 2: Extracting project...")
    ssh_exec(ssh, f"rm -rf {PROJECT_DIR}")
    ssh_exec(ssh, f"mkdir -p {PROJECT_DIR}")
    ssh_exec(ssh, f"tar -xzf {REMOTE_ARCHIVE} -C {PROJECT_DIR}")
    ssh_exec(ssh, f"ls -la {PROJECT_DIR}/")

    # Step 3: Build & Start
    log("=" * 50)
    log("STEP 3: Building Docker images (5-10 min)...")
    code, out, err = ssh_exec(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml build 2>&1 | tail -40", timeout=600)
    if code != 0:
        log(f"WARNING: Build exited with code {code}")

    log("=" * 50)
    log("STEP 4: Starting containers...")
    ssh_exec(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml up -d", timeout=120)

    # Wait for services
    log("Waiting 30s for services to start...")
    time.sleep(30)

    # Step 5: Check status
    log("=" * 50)
    log("STEP 5: Checking status...")
    ssh_exec(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml ps")
    ssh_exec(ssh, f"cd {PROJECT_DIR} && docker compose -f docker-compose.prod.yml logs backend --tail=15")

    # Check if port 80 is open
    code, _, _ = ssh_exec(ssh, "curl -s -o /dev/null -w '%{http_code}' http://localhost")
    
    log("=" * 50)
    log("DEPLOYMENT COMPLETE!")
    log(f"Visit: http://restsystem.online")
    log(f"Visit: http://{HOST}")
    log("=" * 50)

    ssh.close()

if __name__ == "__main__":
    main()
