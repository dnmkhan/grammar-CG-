#!/usr/bin/env python3
"""Turn the models' daily answers into GitHub actions (issues, comments, labels).

  apply.py gemini   (answer in env MODEL_OUT)          -> new idea issues from Gemini, Gemini's critiques
  apply.py claude   (answer in .ai-out/claude-plan.json) -> Claude's ideas and critiques, promotions,
                                                          owner questions, chosen task -> output `task`
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gh import REPO, OUT, api, comment, add_labels, remove_label, open_issues, extract_json, set_output, var

NAME = {'gemini': 'Gemini', 'claude': 'Claude'}
VOTE = {'up': '👍', 'down': '👎', 'neutral': '💬'}


def norm(t):
    return ''.join(ch for ch in t.lower() if ch.isalnum())


def make_ideas(who, ideas, existing):
    made = []
    titles = {norm(i['title']) for i in existing}
    for it in (ideas or [])[:1]:   # one strong idea a round, not a list
        title = str(it.get('title', '')).strip()[:120]
        if not title or norm(title) in titles:
            continue
        size = str(it.get('size', 'M')).upper()[:1]
        size = size if size in 'SML' else 'M'
        body = (f"{str(it.get('body', '')).strip()}\n\n**Зачем:** {str(it.get('why', '')).strip()}\n\n"
                f"_Идею предложил {NAME[who]} · размер {size} · область: {it.get('area', '—')}. "
                f"Второй ИИ оценит её в ближайшем цикле; владелец может поставить метку `ready` (делать) или закрыть issue (не делать)._")
        src = [str(x).strip() for x in it.get('sources') or [] if str(x).strip().startswith('https://')][:4]
        if src:
            body += '\n\n**Источники:**\n' + '\n'.join(f'- {x}' for x in src)
        lab = ['idea', f'from-{who}', f'size-{size}']
        if os.environ.get('ROUND'):
            lab.append('round-' + os.environ['ROUND'])
        if size == 'L':
            lab.append('needs-owner')
        r = api(f'repos/{REPO}/issues', 'POST', {'title': title, 'body': body, 'labels': lab}, check=False) or {}
        if r.get('number'):
            made.append(r['number'])
            titles.add(norm(title))
    return made


def critiques(who, items, open_nums):
    n = 0
    for c in items or []:
        try:
            num = int(str(c.get('issue')).lstrip('#'))
        except (TypeError, ValueError):
            continue
        if num not in open_nums or not str(c.get('comment', '')).strip():
            continue
        comment(num, f"🤖 **{NAME[who]}** {VOTE.get(c.get('vote'), '💬')}\n\n{str(c['comment']).strip()[:3000]}")
        n += 1
    return n


def main():
    who = sys.argv[1]
    iss = [i for i in open_issues() if not i['title'].startswith('📓')]
    nums = {i['number'] for i in iss}
    if who == 'gemini':
        data = extract_json(os.environ.get('MODEL_OUT', ''))
    else:
        p = os.path.join(OUT, 'claude-plan.json')
        data = extract_json(open(p, encoding='utf-8').read()) if os.path.exists(p) else None
    if not isinstance(data, dict):
        print(f'{who}: no usable JSON answer'); set_output('task', ''); set_output('summary', f'{NAME[who]}: ответ не разобран')
        return
    made = make_ideas(who, data.get('ideas'), iss)
    crit = critiques(who, data.get('critiques'), nums)
    json.dump(made, open(os.path.join(OUT, f'{who}-new.json'), 'w'))
    summary = [f"**{NAME[who]}**: новых идей {len(made)}" + (' (' + ', '.join(f'#{n}' for n in made) + ')' if made else '') + f", отзывов {crit}"]
    task = ''
    decide = os.environ.get('STAGE') != 'research'   # research: ideas and critiques only, Gemini has not answered yet
    if who == 'claude':
        by = {i['number']: i for i in iss}
        for n in (data.get('promote') or []) if decide else []:
            n = int(str(n).lstrip('#')) if str(n).lstrip('#').isdigit() else 0
            if n in by and 'needs-owner' not in [l['name'] for l in by[n]['labels']]:
                add_labels(n, ['ready'])
        for o in data.get('owner') or []:
            try:
                n = int(str(o.get('issue')).lstrip('#'))
            except (TypeError, ValueError, AttributeError):
                continue
            if n in by:
                add_labels(n, ['needs-owner']); remove_label(n, 'ready')
                comment(n, f"🤖 **Claude** · нужен ответ владельца\n\n{str(o.get('question', '')).strip()[:1500]}\n\n"
                           "_Ответь комментарием или поставь метку `ready`, чтобы сделать, либо закрой issue._")
        for c in data.get('close') or []:
            try:
                n = int(str(c.get('issue')).lstrip('#'))
            except (TypeError, ValueError, AttributeError):
                continue
            if n in by and 'from-owner' not in [l['name'] for l in by[n]['labels']]:
                comment(n, f"🤖 **Claude** · закрываю: {str(c.get('reason', '')).strip()[:800]}\n\n_Не согласен — открой issue снова._")
                api(f'repos/{REPO}/issues/{n}', 'PATCH', {'state': 'closed', 'state_reason': 'not_planned'}, check=False)
        t = str(data.get('task') or '').lstrip('#')
        if decide and t.isdigit() and int(t) in by:
            lab = [l['name'] for l in by[int(t)]['labels']]
            if 'needs-owner' not in lab and ('ready' in lab or 'from-owner' in lab or int(t) in [int(str(x).lstrip('#')) for x in data.get('promote') or [] if str(x).lstrip('#').isdigit()]):
                task = t
                add_labels(int(t), ['in-progress'])
        if data.get('diary'):
            summary.append(str(data['diary']).strip()[:1500])
        if decide:
            summary.append(f"Делаем: #{task}" if task else 'В этом круге ничего не меняем: сильной идеи нет.')
    open(os.path.join(OUT, f'{who}-summary.md'), 'w', encoding='utf-8').write('\n\n'.join(summary))
    set_output('task', task)


if __name__ == '__main__':
    main()
