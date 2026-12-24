#!/usr/bin/env python3
"""Prepare what the models read. Writes files into .ai-out/ and the Gemini prompt into a step output.

  context.py round NAME WHO   -> .ai-out/context.md (round charter, today's material, issues); WHO=gemini also gemini-prompt.md
  context.py task ISSUE       -> .ai-out/task.md (the issue Claude implements)
  context.py review PR ROUND  -> .ai-out/review.md (PR, diff, test result), output gemini_prompt (review)
"""
import datetime, json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gh import trusted, REPO, OUT, api, open_issues, issue_comments, set_output

ROOT = os.getcwd()
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prompts')
rd = lambda p, n=None: (open(p, encoding='utf-8').read()[:n] if os.path.exists(p) else '')
cut = lambda s, n: (s or '')[:n] + ('…' if s and len(s) > n else '')


def labels(i):
    return [l['name'] for l in i.get('labels', [])]


def issues_md(issues, with_comments=True, limit=40):
    lines = []
    for i in issues[:limit]:
        lines.append(f"### #{i['number']} {i['title']}\nlabels: {', '.join(labels(i)) or '—'} · автор: {i['user']['login']}\n{cut(i.get('body') or '', 1200)}")
        if with_comments and i.get('comments'):
            for c in issue_comments(i['number'], 5):
                lines.append(f"> {c['user']['login']}: {cut(c['body'], 500)}".replace('\n', '\n> '))
        lines.append('')
    return '\n'.join(lines)


def git(*a):
    return subprocess.run(['git', *a], capture_output=True, text=True).stdout


def round_units():
    """Three units a day in book order: the whole book is checked again every 51 days. Theory and practice of one day look at the same units."""
    units = json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8'))
    day = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=5)).date().toordinal()
    return [units[(day * 3 + k) % len(units)] for k in range(3)]


def material(name):
    """What this round must look at with its own eyes."""
    if name == 'design':
        return '## Measurements of the pages (tools/team/shots.py)\n' + (rd(os.path.join(OUT, 'shots', 'pages.md')) or '(no screenshots this time)')
    keep = (lambda k: k != 'c') if name == 'theory' else (lambda k: k in ('id', 't', 'r', 'lv', 'c', 'cq'))
    out = ['## Units of the day (from data/units.json; `c` = cards, `p` = points, `m` = mistakes, `x` = explanation)']
    for u in round_units():
        out.append(f"### Unit {u['id']} — {u['t']}\n" + json.dumps({k: v for k, v in u.items() if keep(k)}, ensure_ascii=False))
    return '\n\n'.join(out)


def round_(name, who):
    iss = [i for i in open_issues() if not i['title'].startswith('📓')]
    iss.sort(key=lambda i: ('from-owner' not in labels(i), f'round-{name}' not in labels(i), -i['number']))
    closed = api(f'repos/{REPO}/issues?state=closed&per_page=40') or []
    ideas = [i for i in iss if 'idea' in labels(i)]
    ctx = '\n'.join([
        f'# Round «{name}»', '', rd(os.path.join(P, f'round_{name}.md')), '', material(name), '',
        f'## Open issues ({len(ideas)} ideas wait)', issues_md(iss) or '(none)', '',
        '## Recently closed or rejected (do not propose again)', '\n'.join(f"- #{i['number']} {i['title']}" for i in closed if 'pull_request' not in i and trusted(i)) or '(none)', '',
        '## Recent commits', git('log', '--oneline', '-25'), '',
        '## CHANGELOG.md (top)', rd(os.path.join(ROOT, 'CHANGELOG.md'), 7000),
    ])
    open(os.path.join(OUT, 'context.md'), 'w', encoding='utf-8').write(ctx)
    if who == 'gemini':
        todo = [i['number'] for i in iss if 'from-claude' in labels(i) and not any('Gemini' in c['body'][:40] for c in issue_comments(i['number'], 20))]
        prompt = rd(os.path.join(P, 'gemini_round.md')).replace('{{CRITIQUE}}', ', '.join(f'#{n}' for n in todo) or 'none')
        prompt += '\n\n---\n' + rd(os.path.join(P, 'quality.md')) + '\n\n---\nAGENTS.md (project rules):\n' + rd(os.path.join(ROOT, 'AGENTS.md'), 14000) + '\n\n---\n' + ctx[:150000]
        open(os.path.join(OUT, 'gemini-prompt.md'), 'w', encoding='utf-8').write(prompt)


def task(num):
    i = api(f'repos/{REPO}/issues/{num}')
    md = [f"# Issue #{num}: {i['title']}", f"labels: {', '.join(labels(i))}", '', i.get('body') or '', '', '## Discussion']
    for c in issue_comments(num, 15):
        md.append(f"**{c['user']['login']}**: {c['body']}\n")
    open(os.path.join(OUT, 'task.md'), 'w', encoding='utf-8').write('\n'.join(md))


def units_diff(limit=30000):
    """Readable diff of data/units.json: one «было → стало» block per changed text field (theory and cards)."""
    import json, subprocess
    base = subprocess.run(['git', 'merge-base', 'origin/main', 'HEAD'], capture_output=True, text=True).stdout.strip()
    old = subprocess.run(['git', 'show', f'{base}:data/units.json'], capture_output=True, text=True).stdout
    try:
        O = {u['id']: u for u in json.loads(old)}; N = json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8'))
    except Exception:
        return ''
    def flat(o, path=''):
        if isinstance(o, str): yield path, o
        elif isinstance(o, list):
            for i, x in enumerate(o): yield from flat(x, f'{path}[{i}]')
        elif isinstance(o, dict):
            for k, v in o.items(): yield from flat(v, f'{path}.{k}')
    out, n = [], 0
    for u in N:
        a = dict(flat(O.get(u['id'], {}))); b = dict(flat(u))
        for k in sorted(set(a) | set(b)):
            if a.get(k) != b.get(k):
                n += 1; out.append(f"Unit {u['id']} {k}\n- {a.get(k, '(нет)')}\n+ {b.get(k, '(удалено)')}")
    if not n: return ''
    text = '\n\n'.join(out)
    return f"\n\n## data/units.json — {n} changed fields\n" + (text if len(text) <= limit else text[:limit] + f'\n… (ещё {len(text) - limit} символов)')


def review(pr, rnd):
    p = api(f'repos/{REPO}/pulls/{pr}')
    git('fetch', '--depth', '50', 'origin', 'main')
    # code first: a big text or a generated file must not push it out of the limit. Long texts are shown part by part, round K = part K
    gen = [':(exclude)audio/*.mp3', ':(exclude)audio/index.json', ':(exclude)audio/dict.json', ':(exclude)data/units.json', ':(exclude)data/dict-base.json', ':(exclude)data/dict-ru.json', ':(exclude)content/dict/ipa.json']
    code = git('diff', 'origin/main...HEAD', '--', 'src', 'static', '.github', 'AGENTS.md') + git('diff', 'origin/main...HEAD', '--', '.', ':(exclude)src', ':(exclude)static', ':(exclude).github', ':(exclude)AGENTS.md', ':(exclude)content', *gen)
    text = git('diff', 'origin/main...HEAD', '--', 'content', *gen)
    room = max(22000, 68000 - len(code)); n = max(1, -(-len(text) // room)); k = (int(rnd) - 1) % n
    # code that does not fit goes part by part too, whole files where possible, and the reviewer is told what is not shown
    limit = 68000 - min(len(text), room); files = ['diff --git ' + x for x in re.split(r'^diff --git ', code, flags=re.M)[1:]]; parts = [[]]
    for f in files:
        head = f.split('\n', 1)[0] + ' (continued)\n'
        for piece in [(head if i else '') + f[i:i + limit] for i in range(0, len(f), limit)]:
            if parts[-1] and sum(map(len, parts[-1])) + len(piece) > limit: parts.append([])
            parts[-1].append(piece)
    c = (int(rnd) - 1) % len(parts); name = lambda x: (re.match(r'diff --git a/(\S+)', x) or [0, '(continued)'])[1]
    diff = git('diff', '--stat', 'origin/main...HEAD', '--', '.', ':(exclude)audio/*.mp3') + '\n' + ''.join(parts[c])
    if len(parts) > 1: diff += f'\n\n### Code: part {c + 1} of {len(parts)}. Not shown in this round: ' + ', '.join(sorted({name(x) for i, p in enumerate(parts) if i != c for x in p}))
    if text: diff += f'\n\n### Texts of content/, part {k + 1} of {n}\n' + text[k * room:(k + 1) * room]
    diff += units_diff()   # data/units.json is one 1.5 MB line: show changed fields readably instead of eating the whole limit
    tests = rd(os.path.join(OUT, 'tests.txt'))
    tests = tests[-6000:]
    prev = [c for c in (api(f'repos/{REPO}/issues/{pr}/comments?per_page=100') or []) if trusted(c) and c['body'].startswith('🤖')][-4:]
    md = '\n'.join([f"# Pull request #{pr}: {p['title']} (review round {rnd})", f"author: {p['user']['login']} · branch: {p['head']['ref']}", '',
                    cut(p.get('body') or '', 4000), '', '## Test results (python tests/run_all.py)', tests or '(tests not run)', '',
                    '## Earlier review comments', '\n\n'.join(cut(c['body'], 2500) for c in prev) or '(none)', '',
                    '## Diff', cut(diff, 74000)])
    open(os.path.join(OUT, 'review.md'), 'w', encoding='utf-8').write(md)
    prompt = rd(os.path.join(P, 'review.md')).replace('{{WHO}}', 'Gemini') + '\n\n---\nAGENTS.md (project rules):\n' + rd(os.path.join(ROOT, 'AGENTS.md'), 11000) + '\n\n---\n' + md[:88000]
    open(os.path.join(OUT, 'gemini-prompt.md'), 'w', encoding='utf-8').write(prompt)
    set_output('gemini_prompt', prompt)


if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'round':
        round_(sys.argv[2], sys.argv[3])
    elif mode == 'task':
        task(int(sys.argv[2]))
    elif mode == 'review':
        review(int(sys.argv[2]), int(sys.argv[3]))
