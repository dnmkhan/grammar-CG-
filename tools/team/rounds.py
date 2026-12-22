#!/usr/bin/env python3
"""Three rounds a day: theory, practice, design (docs/TEAM.md).

  rounds.py gate   which round starts now -> outputs run=true|false, round; marks the start in the diary
  rounds.py next   start the workflow again; its gate takes the next round of the day or stops

The gate is safe to call at any time: today's finished rounds are read from the diary, a pull request under review blocks a new
round, and outside the owner's hours (his Mac is on, Gemini answers) nothing starts.
"""
import datetime as dt, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gh import REPO, api, gh, diary, ensure_labels, issue_comments, open_issues, set_output, team_pr

ROUNDS = ['theory', 'practice', 'design']
NAME = {'theory': 'Теория', 'practice': 'Практика', 'design': 'Интерфейс'}
TZ = dt.timezone(dt.timedelta(hours=5))          # Almaty
FROM, TO = dt.time(14, 30), dt.time(21, 30)      # a round that starts by 21:30 ends before 23:00
BOT = 'github-actions[bot]'


def order(day):
    """Another round goes first every day, so the last one is not always the one that the evening cuts off."""
    k = day.toordinal() % 3
    return ROUNDS[k:] + ROUNDS[:k]


def mark(day, r):
    return f'<!-- round:{day.isoformat()}:{r} -->'


def done_today(day):
    start = dt.datetime.combine(day, dt.time(), TZ).astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    text = ''
    for i in open_issues():
        if i['title'].startswith('📓 Дневник команды'):
            cs = api(f"repos/{REPO}/issues/{i['number']}/comments?since={start}&per_page=100") or []
            text += '\n'.join(c['body'] for c in cs if c['user']['login'] == BOT)
    return [r for r in ROUNDS if mark(day, r) in text]


def under_review():
    for p in api(f'repos/{REPO}/pulls?state=open&per_page=50') or []:
        if team_pr(p) and 'needs-owner' not in [l['name'] for l in p['labels']]:
            return p
    return None


def last_round(num):
    """The review round that was reached, so a restarted review does not get three fresh tries."""
    seen = [int(n) for c in issue_comments(num, 100) for n in re.findall(r'проверка, раунд (\d+)', c['body'][:80])]
    return max(seen, default=1)


def review_active():
    for st in ('in_progress', 'queued', 'pending', 'waiting'):
        r = api(f'repos/{REPO}/actions/workflows/team-review.yml/runs?status={st}&per_page=1', check=False) or {}
        if r.get('total_count'):
            return True
    return False


def pick(now, done, want='auto', force=False):
    """(round, reason): round is '' when nothing starts."""
    if want in ROUNDS:
        return want, 'manual'
    if not force and not FROM <= now.time() < TO:
        return '', 'outside 14:30–21:30'
    left = [r for r in order(now.date()) if r not in done]
    return (left[0], 'next of the day') if left else ('', 'all three rounds are done')


def gate():
    now = dt.datetime.now(TZ)
    want, force = os.environ.get('ROUND', 'auto') or 'auto', os.environ.get('FORCE') == 'true'
    p = under_review()
    if p:
        if not review_active():      # the review was lost (a cancelled run): start it again
            gh('workflow', 'run', 'team-review.yml', '-f', f"pr={p['number']}", '-f', f"round={last_round(p['number'])}", check=False)
        print(f"#{p['number']} is under review"); set_output('run', 'false'); return
    done = done_today(now.date())
    r, why = pick(now, done, want, force)
    print(r or '-', why)
    set_output('run', 'true' if r else 'false'); set_output('round', r)
    if r:
        ensure_labels()
        diary(f'{mark(now.date(), r)}\n▶️ **Круг {len(set(done) | {r})} из 3 · {NAME[r]}** начат')


def start_next():
    gh('workflow', 'run', 'team-rounds.yml', check=False)


if __name__ == '__main__':
    {'gate': gate, 'next': start_next}[sys.argv[1]]()
