#!/usr/bin/env python3
"""Run Google's Antigravity CLI (`agy -p`) with the owner's Google AI Pro login, on the owner's Mac
(self-hosted GitHub runner). agy prints nothing when stdout is not a terminal, so it runs inside a
pseudo-terminal here. Usage: agy_run.py PROMPT_FILE OUTPUT_FILE   (model: env AGY_MODEL, optional)
"""
import os, pty, re, select, shutil, subprocess, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gh import extract_json

prompt = open(sys.argv[1], encoding='utf-8').read()
out_path = sys.argv[2]
agy = shutil.which('agy') or os.path.expanduser('~/.local/bin/agy')
if not os.path.exists(agy):
    sys.exit('agy not found: install the Antigravity CLI on this Mac (see docs/TEAM.md)')
help_ = subprocess.run([agy, '--help'], capture_output=True, text=True, stdin=subprocess.DEVNULL)
EXTRA = ['--print-timeout', '14m'] if '--print-timeout' in (help_.stdout + help_.stderr) else []   # the default is 5 minutes
if os.environ.get('AGY_MODEL', '').strip():
    EXTRA += ['--model', os.environ['AGY_MODEL'].strip()]



def ask(text, limit):
    """One question; '' when it timed out, failed or gave nothing. Permissions are never skipped: a tool the owner did not allow is refused."""
    master, slave = pty.openpty()
    proc = subprocess.Popen([agy, '-p', text, *EXTRA], stdin=slave, stdout=slave, stderr=slave, close_fds=True,
                            env={**os.environ, 'TERM': 'dumb', 'NO_COLOR': '1', 'COLUMNS': '400'})
    os.close(slave)
    buf, t0 = bytearray(), time.time()
    while True:
        if time.time() - t0 > limit:
            proc.kill(); proc.wait(); os.close(master); print(f'agy timed out after {limit} s'); return ''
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
    proc.wait(); os.close(master)
    out = re.sub(r'\x1b\[[0-?]*[ -/]*[@-~]|\x1b\][^\x07]*\x07|\r', '', buf.decode('utf-8', 'replace'))
    print(f'agy exit {proc.returncode}, {len(out)} chars'); print('--- agy output (head) ---'); print(out[:2500])
    return '' if proc.returncode else out


if shutil.which('caffeinate'):                  # macOS: no idle sleep while Gemini answers (ends together with this script)
    subprocess.Popen(['caffeinate', '-i', '-s', '-w', str(os.getpid())], stdin=subprocess.DEVNULL)
need = os.environ.get('AGY_NEED', '')            # a complete answer: `json` = one whole JSON object, else this text (VERDICT:)
good = lambda t: bool(t.strip()) and (isinstance(extract_json(t), dict) if need == 'json' else not need or need in t)
text = ask(prompt, int(os.environ.get('AGY_TIMEOUT', '840')))
if not good(text):                               # a refused tool or a cut answer: once more, from the given text only
    print('--- second try without tools ---')
    again = ask(prompt + '\n\nIMPORTANT: do not use any tools now. Answer only from the text above, in the exact format asked for.', int(os.environ.get('AGY_TIMEOUT', '840')))
    text = again if good(again) or not text.strip() else text
open(out_path, 'w', encoding='utf-8').write(text)
if not text.strip():
    sys.exit(1)
