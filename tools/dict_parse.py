#!/usr/bin/env python3
"""content/dict/*.txt -> data/dict.json: the checked dictionary of the trainer's own words (format: content/dict/README.md).

  python3 tools/dict_parse.py     check the texts and print the numbers
"""
import glob, hashlib, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'content', 'dict')
POS = set('nvardpcimxu')
rows = lambda f: [(i, l.rstrip('\n')) for i, l in enumerate(open(f, encoding='utf-8'), 1) if l.strip() and not l.startswith('#')]


def cut(s, sep):
    """Split at a separator that stands outside brackets."""
    out, d, cur = [], 0, ''
    for ch in s:
        d += (ch == '(') - (ch == ')')
        if ch == sep and d == 0: out.append(cur.strip()); cur = ''
        else: cur += ch
    return out + [cur.strip()]


def block(b, where):
    """«tr; tr (meaning) = syn # ant + en — ru / en — ru» -> [senses, syn, ant, uses]"""
    uses = []
    if ' + ' in b:
        b, u = b.split(' + ', 1)
        acc = ''
        for x in u.split(' / '):                       # «arrive in Almaty / at the airport — …» is one use
            acc = f'{acc} / {x}' if acc else x
            if ' — ' in acc: uses.append([y.strip() for y in acc.split(' — ', 1)]); acc = ''
        if acc:
            if not uses: sys.exit(f'{where}: «{acc}» needs « — »')
            uses[-1][1] += ' / ' + acc
    b, _, ant = b.partition(' # '); b, _, syn = b.partition(' = ')
    # an antonym after the uses («wake up — проснуться # fall asleep»)
    if uses and ' # ' in uses[-1][1]:
        uses[-1][1], ant = uses[-1][1].split(' # ', 1)
    ls = lambda s: [x.strip() for x in s.split(',') if x.strip()]
    sen = []
    for s in cut(b.strip(), ';'):
        m = re.match(r'^(.*?)\s*\((.*)\)$', s)
        sen.append([m[1], m[2]] if m and m[1] else [s.strip('()') if s.startswith('(') and s.endswith(')') else s])
    return [sen, ls(syn), ls(ant), uses]


def fnv(s):
    """the same key as audKey() of the trainer: a recording is found by its text"""
    h = 0x811c9dc5
    for b in re.sub(r'\s+', ' ', s).strip().encode('utf-8'): h = ((h ^ b) * 0x01000193) & 0xffffffff
    return f'{h:08x}'


def examples(W):
    """ex-*.txt: «word 2: sentence — перевод», 2 = the number of the meaning → {word: [[1, en, ru]]} (counted from 0)"""
    H = {w[0]: w[1] for w in W}; out = {}; seen = set()
    for f in sorted(glob.glob(os.path.join(D, 'ex-*.txt'))):
        for i, l in enumerate(open(f, encoding='utf-8'), 1):
            l = l.strip(); where = f'{os.path.basename(f)}:{i}'
            if not l or l[0] == '#': continue
            m = re.match(r"([A-Za-z][A-Za-z' -]*?)(?: (\d+))?: (.+?) — (.*[А-Яа-яЁё].*)$", l)
            if not m: sys.exit(f'{where}: «{l}» is not «word 2: sentence — перевод»')
            w, k = m[1], int(m[2] or 1) - 1
            if w not in H: sys.exit(f'{where}: «{w}» is not in the core')
            if k >= sum(len(b[1]) for b in H[w]): sys.exit(f'{where}: «{w}» has no meaning {k + 1}')
            if (w, k, m[3]) in seen: sys.exit(f'{where}: the sentence is there twice')
            seen.add((w, k, m[3])); out.setdefault(w, []).append([k, m[3], m[4]])
    for v in out.values(): v.sort(key=lambda x: x[0])
    return out


def parse():
    W, seen = [], {}
    for f in sorted(glob.glob(os.path.join(D, 'core-*.txt'))):
        for i, l in rows(f):
            where = f'{os.path.basename(f)}:{i}'; m = re.match(r"^([A-Za-z][A-Za-z' /-]*?) ([nvardpcimxu]): (.+)$", l)
            if not m: sys.exit(f'{where}: cannot read «{l[:60]}»')
            ps = []
            for b in re.split(r'\|(?=[nvardpcimxu]: )', m[2] + ': ' + m[3]):
                p, _, t = b.partition(': '); ps.append([p, *block(t, where)])
            have = [b[0] for b in (W[seen[m[1]]][1] if m[1] in seen else [])]
            if any(b[0] in have for b in ps): sys.exit(f'{where}: «{m[1]}» already has such a part of speech')
            if m[1] in seen:                              # may (modal) and may (month) are two entries of one card
                W[seen[m[1]]][1].extend(ps); continue
            seen[m[1]] = len(W); W.append([m[1], ps])
    al = {}
    for i, l in rows(os.path.join(D, 'alias.txt')):
        a, _, b = l.partition('>')
        if b not in seen: sys.exit(f'alias.txt:{i}: «{b}» is not in the core')
        al[a] = b
    ph = []
    for i, l in rows(os.path.join(D, 'phrases.txt')):
        a, _, t = l.partition(' = ')
        if not t: sys.exit(f'phrases.txt:{i}: no translation')
        sen, syn, ant, _ = block(t, f'phrases.txt:{i}'); sep = a.endswith('~'); ph.append([a.rstrip('~ ').strip(), int(sep), sen, syn, ant])
    ru = {}
    for i, l in rows(os.path.join(D, 'ui.txt')):
        a, _, t = l.partition(' = ')
        ru[a.replace('ё', 'е')] = [[[y.strip() for y in re.sub(r'\s*\([^)]*\)$', '', x).split(',')], (re.search(r'\(([^)]*)\)$', x) or [0, ''])[1]] for x in cut(t, ';')]
    # Russian -> English from the checked words themselves: the first translation of the first meaning weighs most
    inv = {}
    for w, ps in W:
        for bi, b in enumerate(ps):
            for si, s in enumerate(b[1]):
                for ti, x in enumerate(cut(s[0], ',')):
                    k = x.lower().strip().replace('ё', 'е')
                    if re.match('^[а-яё][а-яё -]*$', k): inv.setdefault(k, []).append((bi * 2 + si * 1.5 + ti, w))
    inv = {k: [w for _, w in sorted(set(v))][:6] for k, v in inv.items()}
    verbs = {}
    for v in json.load(open(os.path.join(ROOT, 'data', 'verbs.json'), encoding='utf-8')):
        for k in ('v2', 'v3'):
            for x in re.split(r'[/,]\s*', str(v.get(k, ''))):
                x = re.sub(r'[^a-z]', '', x.lower())
                if x and x != v['v1']: verbs.setdefault(x, {'b': v['v1'], 'f': ''}); verbs[x]['f'] += k[1]
    ipa = json.load(open(os.path.join(D, 'ipa.json'), encoding='utf-8'))
    # the big layer is loaded only when it is needed and is kept on the device: its version is part of the address
    bv = hashlib.sha1(b''.join(open(os.path.join(ROOT, 'data', f), 'rb').read() for f in ('dict-base.json', 'dict-ru.json'))).hexdigest()[:8]
    return {'v': 1, 'bv': bv, 'ex': examples(W), 'ipa': {k: x for k, x in ipa.items() if k in seen}, 'w': W, 'al': al, 'ph': ph, 'ru': ru, 'inv': inv, 'vf': {k: [x['b'], x['f']] for k, x in verbs.items()}}


def write(path):
    json.dump(parse(), open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    d = parse(); H = {x[0].lower() for x in d['w']} | set(d['al']) | {x[0] for x in d['ph']}
    print('synonyms outside the core:', ', '.join(sorted({y for x in d['w'] for b in x[1] for y in b[2] + b[3] if y.lower() not in H and ' ' not in y})))
    print(f"{len(d['w'])} words, {len(d['ph'])} expressions, {len(d['ru'])} Russian terms, {len(d['inv'])} Russian words, {len(d['vf'])} verb forms, {len(json.dumps(d, ensure_ascii=False).encode()) // 1024} KB")
