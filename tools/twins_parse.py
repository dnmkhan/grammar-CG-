#!/usr/bin/env python3
"""content/twins.txt -> data/twins.json: «twins» of cards (same rule, another sentence) shown at repetitions.
Run after editing content/twins.txt, then tools/build.py and tests/run_all.py twins_test."""
import itertools, json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARD = {c['id']: dict(c, u=u['id']) for u in json.load(open(os.path.join(R, 'data/units.json'), encoding='utf-8')) for c in u['c']}

def expand(s):
    """{a|b} -> every variant; an empty option is allowed: {|, please}"""
    parts = re.split(r'\{([^{}]*)\}', s)
    opts = [[p] if i % 2 == 0 else p.split('|') for i, p in enumerate(parts)]
    out = []
    for v in itertools.product(*opts):
        t = re.sub(r'\s+', ' ', ''.join(v)).strip()
        if t not in out: out.append(t)
    return out

def fill(f, a):
    parts = re.split(r'\s*\.\.\.\s*', a); i = iter(parts)
    s = re.sub(r'___(?:\s*\([^()]*\))?', lambda m: next(i, ''), f)
    return re.sub(r'\s+', ' ', re.sub(r"\s+(?='(?:m|s|re|ve|ll|d)\b)", '', s)).strip()

def parse():
    out = {}; bad = []
    for n, ln in enumerate(open(os.path.join(R, 'content/twins.txt'), encoding='utf-8'), 1):
        ln = ln.rstrip('\n')
        if not ln.strip() or ln.startswith('#'): continue
        p = [x.strip() for x in re.split(r'(?<=\s)\|(?=\s)', ln)]
        if len(p) != 4: bad.append(f'line {n}: {len(p)} fields, need 4'); continue
        cid, f, ans, x = p; c = CARD.get(cid)
        if not c: bad.append(f'line {n}: no card {cid}'); continue
        y = c['y']; t = {'y': y, 'f': f, 'x': x}; gaps = f.count('___')
        if y == 'c':
            t['o'] = [a.strip() for a in ans.split('//')]; t['k'] = 0; t['full'] = fill(f, t['o'][0])
            if len(set(t['o'])) < 2 or gaps != 1: bad.append(f'line {n}: choice needs one gap and 2+ different options')
        else:
            t['a'] = list(dict.fromkeys(v for a in ans.split('//') for v in expand(a.strip())))
            if y == 'g':
                t['full'] = fill(f, t['a'][0])
                for a in t['a']:
                    if len(re.split(r'\.\.\.', a)) != gaps: bad.append(f'line {n}: {gaps} gaps, answer «{a}»')
            elif y not in 'te': bad.append(f'line {n}: card type {y} has no twins')
            elif y == 't' and not re.search('[А-Яа-я]', f): bad.append(f'line {n}: a translation needs a Russian sentence')
        if f == c['f']: bad.append(f'line {n}: same sentence as the card')
        out.setdefault(cid, []).append(t)
    if bad: sys.exit('\n'.join(bad))
    return out

if __name__ == '__main__':
    o = parse()
    with open(os.path.join(R, 'data/twins.json'), 'w', encoding='utf-8') as f:
        f.write('{\n' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in o.items()) + '\n}\n')
    print(sum(map(len, o.values())), 'twins for', len(o), 'cards in', len({CARD[k]['u'] for k in o}), 'units')
