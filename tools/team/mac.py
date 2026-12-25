#!/usr/bin/env python3
"""mac.py -> output awake=true|false: does the owner's Mac take jobs now?

Starts mac-ping.yml (a two-second job for the Mac) and waits WAIT minutes. No answer: the ping is cancelled and Gemini is asked through
the API, or Claude works alone. The Mac runs one job at a time, so a busy Mac counts as awake when it is doing the team's own job.
"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gh import REPO, api, gh, set_output

WAIT = int(os.environ.get('MAC_WAIT', '8'))          # minutes
WF = f'repos/{REPO}/actions/workflows/mac-ping.yml/runs?event=workflow_dispatch&per_page=20'


def busy():
    """One of the team's own jobs is running on the Mac right now."""
    for wf in ('team-review.yml', 'team-rounds.yml'):
        for r in (api(f'repos/{REPO}/actions/workflows/{wf}/runs?status=in_progress&per_page=5', check=False) or {}).get('workflow_runs', []):
            for j in (api(f"repos/{REPO}/actions/runs/{r['id']}/jobs?per_page=50", check=False) or {}).get('jobs', []):
                if j['name'] in ('gemini_mac', 'gemini_retry') and j['status'] == 'in_progress':
                    return True
    return False


def main(sleep=time.sleep):
    me = os.environ.get('GITHUB_RUN_ID', 'local') + '-' + os.environ.get('GITHUB_RUN_ATTEMPT', '1') + '-' + os.environ.get('GITHUB_JOB', '')
    gh('workflow', 'run', 'mac-ping.yml', '-f', f'id={me}', check=False)
    run = None
    for _ in range(WAIT * 6):
        sleep(10)
        run = next((r for r in (api(WF, check=False) or {}).get('workflow_runs', []) if r.get('display_title', '').endswith(me)), None)
        if run and run['status'] in ('in_progress', 'completed'):
            awake = run['status'] == 'in_progress' or run.get('conclusion') == 'success'
            print('the Mac is awake' if awake else f"ping: {run.get('conclusion')}"); set_output('awake', str(awake).lower()); return awake
    if busy():
        print('the Mac is busy with a job of the team'); set_output('awake', 'true'); return True
    if run:
        api(f"repos/{REPO}/actions/runs/{run['id']}/cancel", 'POST', check=False)
    print(f'the Mac did not answer in {WAIT} minutes: going on without it'); set_output('awake', 'false'); return False


if __name__ == '__main__':
    main()
