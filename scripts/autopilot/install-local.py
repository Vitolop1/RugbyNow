#!/usr/bin/python3
"""Reinstall reviewed local operational files; never changes credentials or main."""
import os
from pathlib import Path
import shutil
import subprocess

source = Path(__file__).resolve().parent
home = Path.home()
runtime = home/'.local/lib/rugbynow-autopilot'
runtime.mkdir(parents=True,exist_ok=True)
bin_dir = home/'.local/bin'
bin_dir.mkdir(parents=True,exist_ok=True)
unit_dir = home/'.config/systemd/user'
unit_dir.mkdir(parents=True,exist_ok=True)
for name in [
        'opportunities.py', 'test_opportunities.py', 'progress.py', 'test_progress.py',
        'benchmark.mjs', 'quota_policy.py', 'dispatch_v57.py', 'test_quota_policy.py',
        'queue_policy.py', 'resume-v57.mjs', 'competition-catalog.json', 'competition_discovery.py',
        'test_formal_queue_policy.py', 'test_competition_discovery.py', 'test_dispatch_v57.py',
]:
    shutil.copyfile(source/name,runtime/name)
for name in ['rugbynow-autopilot-start','rugbynow-autopilot-stop','rugbynow-autopilot-status','rugbynow-wsl-keepalive','rugbynow-codex']:
    shutil.copyfile(source/name,bin_dir/name)
    (bin_dir/name).chmod(0o700)
for name in ['rugbynow-opportunities.service','rugbynow-opportunities.timer','rugbynow-progress.service','rugbynow-progress.timer','rugbynow-pdd-v57.service','rugbynow-pdd-v57.timer']:
    shutil.copyfile(source/'systemd'/name,unit_dir/name)
subprocess.run(['systemctl','--user','daemon-reload'],check=True)
print('Reviewed files installed; start/stop state preserved. No credential or GitHub change.')
