"""Small helpers for the AI-team workflows: GitHub API through the `gh` CLI (GH_TOKEN in the environment),
JSON extraction from model answers, GitHub Actions outputs. Used only inside .github/workflows."""
import json, os, re, subprocess, sys, time

REPO = os.environ.get('GITHUB_REPOSITORY', 'dnmkhan/grammar-CG-')
OUT = os.path.join(os.getcwd(), '.ai-out')
os.makedirs(OUT, exist_ok=True)

LABELS = {  # name: (colour, description)
    'idea': ('c5def5', 'Идея улучшения от ИИ-команды'),
    'from-claude': ('d4c5f9', 'Предложил Claude'),
    'from-gemini': ('bfdadc', 'Предложил Gemini'),
    'from-owner': ('fbca04', 'Задача от владельца — в приоритете'),
    'ready': ('0e8a16', 'Одобрено: можно делать'),
    'needs-owner': ('d93f0b', 'Ждёт решения владельца'),
    'in-progress': ('1d76db', 'Сейчас в работе'),
    'round-theory': ('fef2c0', 'Круг «Теория»'), 'round-practice': ('fef2c0', 'Круг «Практика»'), 'round-design': ('fef2c0', 'Круг «Интерфейс»'),
    'ai': ('ededed', 'Сделано ИИ-командой'),
    'size-S': ('f9f9f9', 'Маленькая задача'), 'size-M': ('f9f9f9', 'Средняя задача'), 'size-L': ('f9f9f9', 'Большая задача'),
}


def gh(*args, input=None, check=True):
    read = args[0] == 'api' and (('-X' not in args) or args[args.index('-X') + 1] == 'GET')
    for wait in (5, 20, 60, 0):      # GitHub answers 5xx now and then: ask again, but only for reading (a write could be done twice)
        r = subprocess.run(['gh', *args], input=input, capture_output=True, text=True)
        if not r.returncode or not read or not wait or not re.search(r'HTTP 5\d\d|timeout|connection reset|EOF', r.stderr, re.I):
            break
        time.sleep(wait)
    if check and r.returncode:
        sys.stderr.write(f"gh {' '.join(args[:3])} failed: {r.stderr[-800:]}\n")
        raise SystemExit(1)
    return r.stdout


def api(path, method='GET', fields=None, check=True):
    args = ['api', path, '-X', method, '-H', 'Accept: application/vnd.github+json']
    body = json.dumps(fields) if fields is not None else None
    if body is not None:
        args += ['--input', '-']
    out = gh(*args, input=body, check=check)
    try:
        return json.loads(out) if out.strip() else None
    except json.JSONDecodeError:
        return None


def ensure_labels():
    have = {l['name'] for l in api(f'repos/{REPO}/labels?per_page=100') or []}
    for name, (color, desc) in LABELS.items():
        if name not in have:
            api(f'repos/{REPO}/labels', 'POST', {'name': name, 'color': color, 'description': desc}, check=False)


def comment(num, body):
    api(f'repos/{REPO}/issues/{num}/comments', 'POST', {'body': body}, check=False)


def add_labels(num, labels):
    api(f'repos/{REPO}/issues/{num}/labels', 'POST', {'labels': labels}, check=False)


def remove_label(num, label):
    api(f'repos/{REPO}/issues/{num}/labels/{label}', 'DELETE', check=False)


def open_issues():
    out = []
    for page in range(1, 4):
        batch = api(f'repos/{REPO}/issues?state=open&per_page=100&page={page}') or []
        out += [i for i in batch if 'pull_request' not in i and trusted(i)]
        if len(batch) < 100:
            break
    return out


def trusted(x):
    """The repository is public: anyone may write an issue or a comment. The models read only the owner and the team itself."""
    return x.get('author_association') == 'OWNER' or (x.get('user') or {}).get('login') in ('github-actions[bot]', 'claude[bot]')


def team_pr(p):
    """The team's own pull request: branch ai/… in THIS repository. A fork may name its branch ai/… too: never test, run or merge it."""
    head = p.get('head') or {}
    return str(head.get('ref', '')).startswith('ai/') and ((head.get('repo') or {}).get('full_name') or '').lower() == REPO.lower() and trusted(p)


def issue_comments(num, last=6):
    cs = api(f'repos/{REPO}/issues/{num}/comments?per_page=100') or []
    return [c for c in cs if trusted(c)][-last:]


def extract_json(text):
    """First JSON object in a model answer (code fences and chatter around it are ignored)."""
    if not text:
        return None
    t = re.sub(r'```(?:json)?', '', text)
    start = t.find('{')
    while start >= 0:
        depth, ins, esc = 0, False, False
        for i in range(start, len(t)):
            ch = t[i]
            if ins:
                esc = (ch == '\\' and not esc)
                if ch == '"' and not esc:
                    ins = False
                continue
            if ch == '"':
                ins = True
            elif ch == '{':
                depth += 1
            elif ch == '}':
                depth -= 1
                if depth == 0:
                    try:
                        return json.loads(t[start:i + 1])
                    except json.JSONDecodeError:
                        break
        start = t.find('{', start + 1)
    return None


def set_output(name, value):
    path = os.environ.get('GITHUB_OUTPUT')
    value = str(value)
    if not path:
        print(f'[output] {name}={value[:200]}')
        return
    with open(path, 'a', encoding='utf-8') as f:
        if '\n' in value:
            f.write(f'{name}<<__EOF_{name}__\n{value}\n__EOF_{name}__\n')
        else:
            f.write(f'{name}={value}\n')


def var(name, default):
    v = os.environ.get(name, '')
    return v if v.strip() else default


def diary(text):
    """Append to the pinned «Дневник команды» issue (created on first use)."""
    items = [i for i in open_issues() if i['title'].startswith('📓 Дневник команды')]
    items.sort(key=lambda i: i['number'])
    if items:
        num = items[0]['number']
        for extra in items[1:]:   # keep a single diary
            api(f'repos/{REPO}/issues/{extra["number"]}', 'PATCH', {'state': 'closed', 'state_reason': 'not_planned'}, check=False)
    else:
        made = api(f'repos/{REPO}/issues', 'POST', {'title': '📓 Дневник команды', 'body':
            'Сюда Claude и Gemini каждый день пишут, что сделали. Подпишись на этот issue (Subscribe), '
            'чтобы получать сводки в приложении GitHub на телефоне.'}, check=False) or {}
        num = made.get('number')
    if num:
        comment(num, text)
