#!/usr/bin/env python3
"""Build, serve dist/app on :8766 and dist/site on :8767, run the test suite.

  python3 tests/run_all.py            # quick suite (~10 min)
  python3 tests/run_all.py --full     # + audio coverage of every unit + 10-day simulation (~25 min)
  python3 tests/run_all.py v6_test    # only the named tests

A test passes when it exits with code 0 and its last «errors» line is empty.
Needs: pip install playwright && playwright install chromium
"""
import os, re, subprocess, sys, time, socket
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
QUICK = ['v6_test', 'tools_test', 'learn3_test', 'learn4_test', 'learn5_test', 'practice2_test', 'ai_judge_test', 'lesson_test', 'theory_quality_test', 'plan_test', 'v6_audio', 'site_test', 'cards_audit_test', 'say_right_test', 'plan_cadence_test', 'hint_leak_test', 'situation_test', 'situation_ai_test','med_test', 'sync_merge_test', 'twins_test', 'mastery_test', 'my_cards_test', 'talk_test', 'speak_test', 'blocks_test', 'shell_test', 'dict_test', 'diagnose_test', 'hear_test', 'say_model_test', 'session_ui_test', 'speak_gap_test', 'quiet_test', 'sit_blocks_test', 'duel_errors_test', 'ms_status_test', 'phrase_retry_test', 'cheat_first_test', 'scene_test', 'kk_test', 'layout_test']
FULL = QUICK + ['audio_cov', ('sim_month', '0', '10')]

def serve(port, d):
    s = socket.socket()
    if s.connect_ex(('127.0.0.1', port)) == 0:
        sys.exit(f'Port {port} is busy: stop the other server first, so the tests open THIS build')
    return subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--directory', d], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    tests = args or (FULL if '--full' in sys.argv else QUICK)
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'build.py'), '--check'], check=True)
    os.makedirs(os.path.join(HERE, 'shots'), exist_ok=True)
    procs = [serve(8766, os.path.join(ROOT, 'dist', 'app')), serve(8767, os.path.join(ROOT, 'dist', 'site'))]
    time.sleep(1); bad = []
    try:
        for t in tests:
            name, extra = (t[0], list(t[1:])) if isinstance(t, tuple) else (t, [])
            t0 = time.time()
            r = subprocess.run([sys.executable, os.path.join(HERE, name + '.py')] + extra, capture_output=True, text=True, cwd=ROOT, timeout=1800)
            out = r.stdout + r.stderr
            errs = [l for l in out.splitlines() if re.match(r"^errors:? ", l)]
            last = errs[-1] if errs else ''
            # blocked web fonts (net::ERR_FAILED) and the deliberate bad-key test (401) are expected noise
            noise = re.sub(r"'console: Failed to load resource: (net::ERR_FAILED|the server responded with a status of 401 \(Unauthorized\))',? ?", '', last)
            ok = r.returncode == 0 and (not last or re.search(r"\[\]$", noise.strip()))
            ok = ok and not re.search(r'without a recording: [1-9]|missing [1-9]', out)
            print(f"{'PASS' if ok else 'FAIL'}  {name:16s} {time.time()-t0:5.0f}s  {last[:100]}")
            if not ok:
                bad.append(name); print('\n'.join(out.splitlines()[-25:]))
    finally:
        for p in procs:
            if p: p.terminate()
    print('\nALL PASSED' if not bad else '\nFAILED: ' + ', '.join(bad))
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
