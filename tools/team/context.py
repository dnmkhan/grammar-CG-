#!/usr/bin/env python3
"""Prepare what the models read. Writes files into .ai-out/ and the Gemini prompt into a step output.

  context.py daily            -> .ai-out/context.md, output gemini_prompt (ideas + critique of Claude's ideas)
  context.py task ISSUE       -> .ai-out/task.md (the issue Claude implements)
  context.py review PR ROUND  -> .ai-out/review.md (PR, diff, test result), output gemini_prompt (review)
"""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gh import REPO, OUT, api, open_issues, issue_comments, set_output, ensure_labels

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


def daily():
    ensure_labels()
    iss = [i for i in open_issues() if not i['title'].startswith('📓')]
    closed = api(f'repos/{REPO}/issues?state=closed&per_page=15') or []
    ctx = '\n'.join([
        '# Context for today', '',
        '## Open issues (tasks, ideas, owner requests)', issues_md(iss) or '(none)', '',
        '## Recently closed', '\n'.join(f"- #{i['number']} {i['title']}" for i in closed if 'pull_request' not in i) or '(none)', '',
        '## Recent commits', git('log', '--oneline', '-25'), '',
        '## ROADMAP.md', rd(os.path.join(ROOT, 'ROADMAP.md'), 15000) or '(no ROADMAP.md yet)', '',
        '## CHANGELOG.md (top)', rd(os.path.join(ROOT, 'CHANGELOG.md'), 6000),
    ])
    open(os.path.join(OUT, 'context.md'), 'w', encoding='utf-8').write(ctx)
    claude_ideas = [i for i in iss if 'idea' in labels(i) and 'from-claude' in labels(i)]
    todo = [i['number'] for i in claude_ideas if not any('Gemini' in c['body'][:40] for c in issue_comments(i['number'], 20))]
    prompt = rd(os.path.join(P, 'gemini_daily.md')).replace('{{CRITIQUE}}', ', '.join(f'#{n}' for n in todo) or 'none')
    prompt += '\n\n---\nAGENTS.md (project rules):\n' + rd(os.path.join(ROOT, 'AGENTS.md'), 11000) + '\n\n---\n' + ctx[:60000]
    open(os.path.join(OUT, 'gemini-prompt.md'), 'w', encoding='utf-8').write(prompt)
    set_output('gemini_prompt', prompt)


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
    diff = git('diff', '--stat', 'origin/main...HEAD') + '\n' + git('diff', 'origin/main...HEAD', '--', '.', ':(exclude)audio/*.mp3',
                                                                    ':(exclude)audio/index.json', ':(exclude)data/units.json')
    diff += units_diff()   # data/units.json is one 1.5 MB line: show changed fields readably instead of eating the whole limit
    tests = rd(os.path.join(OUT, 'tests.txt'))
    tests = tests[-6000:]
    prev = [c for c in (api(f'repos/{REPO}/issues/{pr}/comments?per_page=100') or []) if c['body'].startswith('🤖')][-4:]
    md = '\n'.join([f"# Pull request #{pr}: {p['title']} (review round {rnd})", f"author: {p['user']['login']} · branch: {p['head']['ref']}", '',
                    cut(p.get('body') or '', 4000), '', '## Test results (python tests/run_all.py)', tests or '(tests not run)', '',
                    '## Earlier review comments', '\n\n'.join(cut(c['body'], 2500) for c in prev) or '(none)', '',
                    '## Diff', cut(diff, 70000)])
    open(os.path.join(OUT, 'review.md'), 'w', encoding='utf-8').write(md)
    prompt = rd(os.path.join(P, 'review.md')).replace('{{WHO}}', 'Gemini') + '\n\n---\nAGENTS.md (project rules):\n' + rd(os.path.join(ROOT, 'AGENTS.md'), 11000) + '\n\n---\n' + md[:85000]
    open(os.path.join(OUT, 'gemini-prompt.md'), 'w', encoding='utf-8').write(prompt)
    set_output('gemini_prompt', prompt)


if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'daily':
        daily()
    elif mode == 'task':
        task(int(sys.argv[2]))
    elif mode == 'review':
        review(int(sys.argv[2]), int(sys.argv[3]))
