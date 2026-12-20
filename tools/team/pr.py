#!/usr/bin/env python3
"""Pull-request plumbing for the AI team (git + gh with the workflow's GITHUB_TOKEN).

  pr.py open ISSUE            commit Claude's work on branch ai/issue-N-…, open a PR, start the review
  pr.py push PR ROUND         commit fixes on the PR branch and start the next review round
  pr.py decide PR ROUND       read the reviews + test result, then merge / ask for a fix / ask the owner
"""
import json, os, re, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gh import REPO, OUT, api, gh, comment, add_labels, remove_label, set_output, var, diary, extract_json

PROTECTED = ('.github/', 'tools/team/')        # the team may not change its own rules / automation
MAX_ROUNDS = int(var('TEAM_MAX_ROUNDS', '3'))


def sh(*a, check=True):
    r = subprocess.run(list(a), capture_output=True, text=True)
    if check and r.returncode:
        sys.stderr.write(f"{' '.join(a[:3])}: {r.stderr[-1500:]}\n"); raise SystemExit(1)
    return r.stdout


def changed_files():
    sh('git', 'add', '-A')
    return [l for l in sh('git', 'diff', '--cached', '--name-only').splitlines() if l and not l.startswith('.ai-out/')]


def commit(msg):
    sh('git', '-c', 'user.name=AI team (Claude)', '-c', 'user.email=ai-team@users.noreply.github.com', 'commit', '-q', '-m', msg)


def dispatch(pr, rnd):
    gh('workflow', 'run', 'team-review.yml', '-f', f'pr={pr}', '-f', f'round={rnd}', check=False)


def pr_text(issue):
    p = os.path.join(OUT, 'pr.md')
    t = open(p, encoding='utf-8').read().strip() if os.path.exists(p) else ''
    if not t:
        t = f'Задача #{issue}\n\nИзменения по задаче #{issue}.'
    title, _, body = t.partition('\n')
    title = title.lstrip('# ').strip()[:100] or f'Задача #{issue}'
    if not re.search(rf'(close[sd]?|fix(es|ed)?|resolve[sd]?) #{issue}\b', body, re.I):
        body += f'\n\nCloses #{issue}'
    return title, body.strip() + '\n\n_Сделано автоматически ИИ-командой. Проверку проводит второй ИИ, тесты запускаются сами._'


def cmd_open(issue):
    files = changed_files()
    if not files:
        comment(issue, '🤖 **Claude**: в этот раз не получилось внести изменения (подробности — в журнале запуска Actions). Попробую в следующем цикле.')
        remove_label(issue, 'in-progress'); return
    bad = [f for f in files if f.startswith(PROTECTED)]
    if bad:
        sh('git', 'reset', '-q', '--', *bad); sh('git', 'checkout', '--', *bad, check=False)
    branch = f"ai/issue-{issue}-{time.strftime('%m%d-%H%M')}"
    # start the branch from the newest main: a token without the `workflows` permission may not push a branch
    # whose workflow files differ from the default branch
    sh('git', 'stash', 'push', '-q')
    sh('git', 'fetch', '-q', '--depth', '20', 'origin', 'main')
    sh('git', 'checkout', '-q', '-b', branch, 'origin/main')
    if subprocess.run(['git', 'stash', 'pop', '-q']).returncode:
        comment(issue, '🤖 **Claude**: пока я работал, `main` изменился в тех же файлах — повторю задачу в следующем цикле.')
        remove_label(issue, 'in-progress'); return
    sh('git', 'add', '-A')
    title, body = pr_text(issue)
    commit(f'{title} (#{issue})')
    sh('git', 'push', '-q', 'origin', branch)
    r = api(f'repos/{REPO}/pulls', 'POST', {'title': title, 'head': branch, 'base': 'main', 'body': body}) or {}
    num = r.get('number')
    if not num:
        raise SystemExit('PR was not created: enable «Allow GitHub Actions to create and approve pull requests»')
    add_labels(num, ['ai', 'from-claude'] + ([f"round-{os.environ['ROUND']}"] if os.environ.get('ROUND') else []))
    comment(issue, f'🤖 **Claude**: сделал — #{num}. Сейчас его проверит Gemini и тесты.')
    set_output('pr', num)
    dispatch(num, 1)


def cmd_push(pr, rnd):
    files = changed_files()
    if not files:
        add_labels(pr, ['needs-owner'])
        comment(pr, '🤖 **Claude**: не смог исправить замечания автоматически. Нужен взгляд владельца.')
        gh('workflow', 'run', 'team-rounds.yml', check=False); return
    bad = [f for f in files if f.startswith(PROTECTED)]
    if bad:
        sh('git', 'reset', '-q', '--', *bad); sh('git', 'checkout', '--', *bad, check=False)
    commit(f'Исправления по проверке, раунд {rnd}')
    sh('git', 'push', '-q', 'origin', 'HEAD')
    dispatch(pr, rnd + 1)


def verdict(text):
    m = re.findall(r'VERDICT:\s*(APPROVE|CHANGES)', text or '', re.I)
    return m[-1].upper() if m else ''


def cmd_decide(pr, rnd):
    p = api(f'repos/{REPO}/pulls/{pr}')
    if p.get('state') != 'open':
        set_output('action', 'none'); return
    labels = [l['name'] for l in p.get('labels', [])]
    ai_pr = p['head']['ref'].startswith('ai/')
    tests_ok = os.environ.get('TESTS') == 'success'
    reviews = []
    for who, src in (('Gemini', os.environ.get('GEMINI_OUT', '')), ('Claude', os.path.join(OUT, 'claude-review.md'))):
        text = src if who == 'Gemini' else (open(src, encoding='utf-8').read() if os.path.exists(src) else '')
        if text.strip():
            reviews.append((who, text.strip(), verdict(text)))
            comment(pr, f'🤖 **{who}** · проверка, раунд {rnd}\n\n{text.strip()[:60000]}')
    files = [f['filename'] for f in (api(f'repos/{REPO}/pulls/{pr}/files?per_page=100') or [])]
    touches_protected = any(f.startswith(PROTECTED) for f in files)
    approved = bool(reviews) and all(v == 'APPROVE' for _, _, v in reviews)
    if not tests_ok:
        comment(pr, '🧪 Тесты не прошли — подробности в журнале запуска (Actions → Team · review).')
    action = 'none'
    if not ai_pr:
        add_labels(pr, ['needs-owner'])
        comment(pr, ('✅ Оба проверяющих не возражают, тесты зелёные — можно нажимать **Merge**.' if approved and tests_ok else
                     '⚠️ Есть замечания или упавшие тесты — посмотри комментарии выше.'))
    elif approved and tests_ok and not touches_protected and 'needs-owner' not in labels and var('TEAM_AUTOMERGE', 'true') == 'true':
        gh('pr', 'merge', str(pr), '--squash', '--delete-branch', check=False)
        if not (api(f'repos/{REPO}/pulls/{pr}') or {}).get('merged'):      # a conflict or a GitHub refusal: say so, never report a merge that did not happen
            add_labels(pr, ['needs-owner'])
            comment(pr, '🙋 Проверка пройдена, но GitHub не дал влить автоматически (скорее всего, конфликт с новым main). Нужен владелец.')
            diary(f"🙋 #{pr} «{p['title']}» проверен, но не влился сам: ждёт тебя.")
            set_output('action', 'owner'); gh('workflow', 'run', 'team-rounds.yml', check=False); return
        action = 'merged'
        m = re.match(r'ai/issue-(\d+)-', p['head']['ref'])
        if m:      # the task is done even when the PR text forgot «Closes #N»
            remove_label(int(m[1]), 'in-progress'); api(f'repos/{REPO}/issues/{m[1]}', 'PATCH', {'state': 'closed', 'state_reason': 'completed'}, check=False)
        diary(f"✅ Влито #{pr} «{p['title']}» после {rnd} раунд(а) проверки. Сайт обновится через 1–2 минуты.")
    elif rnd < MAX_ROUNDS and 'needs-owner' not in labels and not touches_protected:
        action = 'fix'
        fb = '\n\n'.join(f'### {w} (verdict {v or "?"})\n{t[:20000]}' for w, t, v in reviews)
        if not tests_ok:
            fb += '\n\n### Tests\n' + (open(os.path.join(OUT, 'tests.txt'), encoding='utf-8').read()[-6000:] if os.path.exists(os.path.join(OUT, 'tests.txt')) else 'failed')
        open(os.path.join(OUT, 'feedback.md'), 'w', encoding='utf-8').write(fb)
    else:
        add_labels(pr, ['needs-owner'])
        comment(pr, f'🙋 Нужен владелец: после {rnd} раунд(ов) остались замечания' + (' или PR меняет автоматизацию команды' if touches_protected else '') +
                '. Посмотри комментарии и тестовую ссылку Cloudflare, затем нажми Merge или закрой PR.')
        diary(f"🙋 #{pr} «{p['title']}» ждёт твоего решения.")
        action = 'owner'
    set_output('action', action)
    if ai_pr and action in ('merged', 'owner'):
        gh('workflow', 'run', 'team-rounds.yml', check=False)   # this round is over: the gate starts the next one of the day


if __name__ == '__main__':
    c = sys.argv[1]
    if c == 'open':
        cmd_open(int(sys.argv[2]))
    elif c == 'push':
        cmd_push(int(sys.argv[2]), int(sys.argv[3]))
    elif c == 'decide':
        cmd_decide(int(sys.argv[2]), int(sys.argv[3]))
