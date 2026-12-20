#!/usr/bin/env python3
"""content/blocks.txt -> data/blocks.json («Блоки речи», src/js/46-blocks.js). tools/build.py calls write(); the file is not kept in git."""
import json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
norm = lambda s: ' ' + re.sub(r"[^a-z' ]+", ' ', s.lower()).replace('  ', ' ').strip() + ' '
def clean(p): return re.sub(r'[,\s]*…$', '', p.replace('*', '')).strip()

def parse():
    jobs, topics, bad, b, ids = [], [], [], None, set()
    for n, ln in enumerate(open(os.path.join(R, 'content/blocks.txt'), encoding='utf-8'), 1):
        ln = ln.strip()
        if not ln or (ln.startswith('#') and not ln.startswith('## ')): continue
        if ln.startswith('## '):
            i, t = [x.strip() for x in ln[3:].split('|')]; jobs.append({'id': i, 't': t, 'b': []}); continue
        k = ln[:2]
        if k in ('T:', 'P:'):
            en, ru = ln[2:].split(' = ', 1); topics.append({'p': int(k == 'P:'), 'en': en.strip(), 'ru': ru.strip()})
        elif k == 'E:':
            en, ru = ln[2:].split(' = ', 1); b['e'] = [en.strip(), ru.strip()]
        elif k == 'S:':
            ru, en = ln[2:].split(' | ', 1); b['s'].append([ru.strip(), en.strip()])
        else:
            f = [x.strip() for x in ln.split(' | ')]
            if len(f) != 4 or f[3][:3] not in ('р: ', 'н: ') or f[1].count('*') < 2 or f[1].count('*') % 2: bad.append(f'line {n}: {ln[:60]}'); continue
            if f[0] in ids: bad.append(f'line {n}: id {f[0]} is used twice')
            ids.add(f[0]); b = {'id': f[0], 'p': f[1], 't': clean(f[1]), 'ru': f[2], 'r': int(f[3][0] == 'р'), 'n': f[3][3:], 'e': None, 's': []}; jobs[-1]['b'].append(b)
    for j in jobs:
        for b in j['b']:
            if not b['e'] or len(b['s']) != 3 or len({s[0] for s in b['s']}) != 3: bad.append(f"{b['id']}: needs an example and 3 different situations"); continue
            for en in [b['e'][0]] + [s[1] for s in b['s']]:
                if norm(b['t']) not in norm(en): bad.append(f"{b['id']}: «{en}» does not contain «{b['t']}»")
    if bad: sys.exit('\n'.join(bad))
    return {'jobs': jobs, 'topics': topics}

def texts(d):
    """everything that is spoken"""
    for j in d['jobs']:
        for b in j['b']: yield from [b['t'], b['e'][0]] + [s[1] for s in b['s']]
    for t in d['topics']: yield t['en']

def write(path):
    d = parse()
    with open(path, 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
    return d

if __name__ == '__main__':
    d = parse(); print(sum(len(j['b']) for j in d['jobs']), 'blocks in', len(d['jobs']), 'jobs;', len(d['topics']), 'topics;', len(set(texts(d))), 'phrases to speak')
