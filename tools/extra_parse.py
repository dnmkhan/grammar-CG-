#!/usr/bin/env python3
"""content/duels.txt + content/tenses.txt + content/situations.txt + content/med.txt -> src/js/29-extra-data.js (const EXTRA) + src/js/29b-situations-data.js (EXTRA.situations) + src/js/29c-med-data.js (EXTRA.med). Run after editing those files, then tools/build.py.
New sentences need audio: see tools/audio/README.md."""
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def duels():
    out = []; cur = None; col = None
    for ln in open(os.path.join(R, 'content/duels.txt'), encoding='utf-8'):
        ln = ln.rstrip('\n')
        if not ln.strip() or (ln.startswith('#') and not ln.startswith('## ')): continue
        if ln.startswith('## '):
            i, lv, us, dg = [x.strip() for x in ln[3:].split('|')]
            cur = {'id': i, 'lv': lv, 'units': us.split(','), 'diag': dg, 'q': '', 'trap': '', 'cols': [], 'it': []}; out.append(cur); col = None; continue
        k, v = ln[:2], ln[3:].strip()
        if k == 'Q:': cur['q'] = v
        elif k == 'T:': cur['trap'] = v
        elif k == 'H:':
            h, f = [x.strip() for x in v.split('|')]; col = {'h': h, 'f': f, 'p': [], 'e': None}; cur['cols'].append(col)
        elif k == 'P:': col['p'].append(v)
        elif k == 'E:':
            en, ru = [x.strip() for x in v.split(' = ', 1)]; col['e'] = [en, ru]
        elif k == 'I:':
            parts = [x.strip() for x in v.split(' | ')]
            assert len(parts) == 4, ln
            q, opts, kk, x = parts; o = [s.strip() for s in opts.split('//')]
            kk = int(kk) - 1; assert 0 <= kk < len(o) and '___' in q, ln
            cur['it'].append([q, o, kk, x])
        else: raise SystemExit('bad line: ' + ln)
    for d in out:
        assert d['q'] and d['trap'] and len(d['cols']) >= 2 and len(d['it']) >= 6, d['id']
        for c in d['cols']: assert c['e'] and c['p'], (d['id'], c['h'])
    return out
def tenses():
    out = []; cur = None
    for ln in open(os.path.join(R, 'content/tenses.txt'), encoding='utf-8'):
        ln = ln.rstrip('\n')
        if not ln.strip() or (ln.startswith('#') and not ln.startswith('## ')): continue
        if ln.startswith('## '):
            rc, name, f, ru, us, dg, sw = [x.strip() for x in ln[3:].split('|')]
            r, c = map(int, rc.split())
            cur = {'r': r, 'c': c, 'n': name, 'f': f, 'ru': ru, 'units': us.split(','), 'diag': dg, 'sw': sw, 'e': None, 'g': []}; out.append(cur); continue
        k, v = ln[:2], ln[3:].strip()
        if k == 'E:': en, ru = v.split(' = ', 1); cur['e'] = [en.strip(), ru.strip()]
        elif k == 'G:': assert '**' in v, ln; cur['g'].append(v)
        else: raise SystemExit('bad line: ' + ln)
    assert len(out) == 12
    return out
def situations():
    out = []; cur = None; turn = None
    for ln in open(os.path.join(R, 'content/situations.txt'), encoding='utf-8'):
        ln = ln.rstrip('\n')
        if not ln.strip() or (ln.startswith('#') and not ln.startswith('## ')): continue
        if ln.startswith('## '):
            i, t, us, sc = [x.strip() for x in ln[3:].split('|')]
            cur = {'id': i, 't': t, 'units': us.split(','), 'sc': sc, 'turns': []}; out.append(cur); turn = None; continue
        k, v = ln[:2], ln[3:].strip()
        if k == 'L:':
            en, ru = [x.strip() for x in v.split(' = ', 1)]; turn = {'l': en, 'lr': ru, 'g': '', 'gr': '', 'a': []}; cur['turns'].append(turn)
        elif k == 'G:': turn['g'], turn['gr'] = [x.strip() for x in v.split(' | ', 1)]
        elif k == 'A:': assert '**' in v, ln; turn['a'].append(v)
        else: raise SystemExit('bad line: ' + ln)
    assert len(out) >= 4 and len({s['id'] for s in out}) == len(out)
    for s in out:
        assert 1 <= len(s['units']) <= 3 and len(s['turns']) == 4, s['id']
        for tr in s['turns']: assert tr['g'] and tr['gr'] and 2 <= len(tr['a']) <= 3, (s['id'], tr['l'])
    return out
def _wl(v):   # «ошибка => почему ;; ошибка => почему» -> [[wrong, why], …]
    out = []
    for p in [x.strip() for x in v.split(' ;; ') if x.strip()]:
        w, why = [x.strip() for x in p.split(' => ', 1)]; out.append([w, why])
    return out
def _full(f, a):   # the task with the first answer filled in, hints in brackets removed (= what the app speaks)
    it = iter(re.split(r'\s*(?:\.\.\.|…)\s*', a))
    s = re.sub(r'___', lambda m: next(it, ''), f); s = re.sub(r'\s*\([^)]*\)', '', s)
    s = re.sub(r"\s+'", "'", s); s = re.sub(r'\s+([.,!?])', r'\1', s); return re.sub(r'\s+', ' ', s).strip()
def med():
    """«Медицинский маршрут»: scenarios of ordinary cards (types g, c, t, e) with fixed ids med:<scenario>:<N>."""
    out = []; cur = None
    for ln in open(os.path.join(R, 'content/med.txt'), encoding='utf-8'):
        ln = ln.rstrip('\n')
        if not ln.strip() or (ln.startswith('#') and not ln.startswith('## ')): continue
        if ln.startswith('## '):
            i, t, us, intro = [x.strip() for x in ln[3:].split(' | ')]
            cur = {'id': i, 't': t, 'units': us.split(','), 'in': intro, 'it': []}; out.append(cur); continue
        k, v = ln[:2], ln[3:].strip(); f = [x.strip() for x in v.split(' | ')]
        y = {'G:': 'g', 'C:': 'c', 'T:': 't', 'E:': 'e'}.get(k)
        if not y or cur is None: raise SystemExit('bad line: ' + ln)
        c = {'n': int(f[0]), 'u': f[1], 'y': y}
        if y == 'c':
            assert len(f) == 7, ln
            o, kk, ow = [x.strip() for x in f[3].split('//')], int(f[4]) - 1, [x.strip() for x in f[6].split('//')]
            assert '___' in f[2] and 0 <= kk < len(o) and len(ow) == len(o) and not ow[kk], ln
            c.update(f=f[2], o=o, k=kk, x=f[5], ow=ow, full=_full(f[2], o[kk]))
        else:
            assert len(f) == 6, ln
            c.update(f=f[2], a=[x.strip() for x in f[3].split(' // ')], x=f[4], w=_wl(f[5]))
            if y == 'g':
                assert '___' in c['f'], ln; c['full'] = _full(c['f'], c['a'][0])
        cur['it'].append(c)
    assert out and len({s['id'] for s in out}) == len(out)
    for s in out:
        ns = [c['n'] for c in s['it']]
        assert len(ns) == len(set(ns)) and len(ns) >= 6 and s['in'] and s['t'], s['id']
        for c in s['it']: assert c['u'] in s['units'], (s['id'], c['n'], c['u'])
    return out
def hear():
    """«Слышу сокращения»: unit | sentence with one **piece** | right // wrong | why"""
    out = []; seen = set()
    for ln in open(os.path.join(R, 'content/hear.txt'), encoding='utf-8'):
        ln = ln.strip()
        if not ln or ln.startswith('#'): continue
        u, s, o, x = [y.strip() for y in ln.split(' | ')]; o = [y.strip() for y in o.split(' // ')]
        assert len(re.findall(r'\*\*.+?\*\*', s)) == 1 and len(o) == 2 and o[0] != o[1] and x and s not in seen, ln
        seen.add(s); out.append({'u': u, 's': s, 'o': o, 'x': x})
    return out
if __name__ == '__main__':
    U = {u['id'] for u in json.load(open(os.path.join(R, 'data/units.json')))}
    d, t, st, md, hr = duels(), tenses(), situations(), med(), hear()
    for x in hr: assert x['u'] in U, x
    for x in d + t + st + md:
        for u in x['units']: assert u in U, (x.get('id') or x.get('n'), u)
    js = json.dumps({'duels': d, 'tenses': t}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    open(os.path.join(R, 'src/js/29-extra-data.js'), 'w', encoding='utf-8').write(
        '/* GENERATED by tools/extra_parse.py from content/duels.txt + content/tenses.txt — do not edit by hand */\nconst EXTRA=' + js + ';\n')
    # «Ситуация дня» goes to its own small file, one situation per line, so a change to it stays readable in a diff.
    sj = ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') for x in st)
    open(os.path.join(R, 'src/js/29b-situations-data.js'), 'w', encoding='utf-8').write(
        '/* GENERATED by tools/extra_parse.py from content/situations.txt — do not edit by hand */\nEXTRA.situations=[\n' + sj + '\n];\n')
    # «Медицинский маршрут»: its own file too, one scenario per line.
    mj = ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') for x in md)
    open(os.path.join(R, 'src/js/29c-med-data.js'), 'w', encoding='utf-8').write(
        '/* GENERATED by tools/extra_parse.py from content/med.txt — do not edit by hand */\nEXTRA.med=[\n' + mj + '\n];\n')
    hj = ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') for x in hr)
    open(os.path.join(R, 'src/js/29d-hear-data.js'), 'w', encoding='utf-8').write(
        '/* GENERATED by tools/extra_parse.py from content/hear.txt — do not edit by hand */\nEXTRA.hear=[\n' + hj + '\n];\n')
    print(len(hr), 'to hear;', len(d), 'duels,', sum(len(x['it']) for x in d), 'items;', len(t), 'tenses,', sum(len(x['g']) for x in t), 'tense items;', len(st), 'situations;',
          len(md), 'med scenarios,', sum(len(x['it']) for x in md), 'med cards')
