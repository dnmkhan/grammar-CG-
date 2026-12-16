#!/usr/bin/env python3
"""Run Google's Antigravity CLI (`agy -p`) with the owner's Google AI Pro login, on the owner's Mac
(self-hosted GitHub runner). agy prints nothing when stdout is not a terminal, so it runs inside a
pseudo-terminal here. Usage: agy_run.py PROMPT_FILE OUTPUT_FILE   (model: env AGY_MODEL, optional)
"""
import os, pty, re, select, shutil, subprocess, sys, time

prompt = open(sys.argv[1], encoding='utf-8').read()
out_path = sys.argv[2]
agy = shutil.which('agy') or os.path.expanduser('~/.local/bin/agy')
if not os.path.exists(agy):
    sys.exit('agy not found: install the Antigravity CLI on this Mac (see docs/TEAM.md)')
cmd = [agy, '-p', prompt]
if os.environ.get('AGY_MODEL', '').strip():
    cmd += ['--model', os.environ['AGY_MODEL'].strip()]

master, slave = pty.openpty()
proc = subprocess.Popen(cmd, stdin=slave, stdout=slave, stderr=slave, close_fds=True,
                        env={**os.environ, 'TERM': 'dumb', 'NO_COLOR': '1', 'COLUMNS': '400'})
os.close(slave)
buf, t0, limit = bytearray(), time.time(), int(os.environ.get('AGY_TIMEOUT', '900'))
while True:
    if time.time() - t0 > limit:
        proc.kill(); sys.exit('agy timed out')
    r, _, _ = select.select([master], [], [], 1.0)
    if r:
        try:
            chunk = os.read(master, 65536)
        except OSError:
            chunk = b''
        if not chunk:
            break
        buf += chunk
    elif proc.poll() is not None:
        break
proc.wait()
text = buf.decode('utf-8', 'replace')
text = re.sub(r'\x1b\[[0-?]*[ -/]*[@-~]|\x1b\][^\x07]*\x07|\r', '', text)
open(out_path, 'w', encoding='utf-8').write(text)
print(f'agy exit {proc.returncode}, {len(text)} chars')
print('--- agy output (head) ---'); print(text[:2500])
if proc.returncode or not text.strip():
    print('--- agy output (tail) ---'); print(text[-3000:])
    sys.exit(1)
