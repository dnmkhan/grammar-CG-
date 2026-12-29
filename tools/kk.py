#!/usr/bin/env python3
"""Kazakh version of the trainer: the Russian source stays the master, the build swaps the phrases.

  python3 tools/kk.py todo [ui|extra|blocks|twins/21|units/21|units/_titles]   what has no Kazakh yet (numbered)
  python3 tools/kk.py add NAME FILE [LIST]  put «number<TAB>Kazakh» lines (numbers of `todo NAME` or of its saved output LIST) into content/kk/NAME.txt
  python3 tools/kk.py check             fails if the interface lacks a phrase; lists dead pairs (the Russian phrase has changed)

content/kk/*.txt, content/kk/units/<id>.txt hold pairs:
    = русская фраза          (exactly as in the source; ⏎ = line break)
    > қазақша фраза
A pair belongs to the Russian TEXT, not to a place, so a changed Russian phrase simply loses its Kazakh pair and shows up in `todo`.
In the interface a phrase is the text between two tags; {0} {1} are the inserted values: they may change places, but none may vanish.
`> -` drops a line of a list (a rule, a hint) that Kazakh does not need. In a unit file `+ cardId | answer` adds an accepted English answer that is right only for the Kazakh task («ол» = he / she).
Rules of the language: content/kk/README.md.
"""
import glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KK = os.path.join(ROOT, 'content', 'kk')
rd = lambda p: open(p, encoding='utf-8').read()
CY = re.compile('[А-Яа-яЁё]')
KZ = 'ӘәІіҢңҒғҮүҰұҚқӨөҺһ'
DROP = '-'
NEED = lambda s: bool(CY.search(s) or re.search(r'\bRussian\b|ru-RU', s))
esc1 = lambda s: s.replace('\n', '⏎')


def load(path):
    """-> {ru: kk}, {cardId: [answers]}"""
    P, A = {}, {}
    if not os.path.exists(path):
        return P, A
    ru = None
    for i, l in enumerate(rd(path).split('\n'), 1):
        if l.startswith('= '):
            ru = l[2:].replace('⏎', '\n')
        elif l.startswith('> '):
            if ru is None:
                sys.exit(f'{path}:{i}: «>» without «=»')
            P[ru] = l[2:].replace('⏎', '\n'); ru = None
        elif l.startswith('+ '):
            c, a = l[2:].split('|', 1); A.setdefault(c.strip(), []).append(a.strip())
        elif l.strip() and not l.startswith('#'):
            sys.exit(f'{path}:{i}: unknown line «{l[:40]}»')
    return P, A


# ---------- JavaScript literals ----------
RX_PREV = re.compile(r'(?:^|[(,=:\[!&|?{};+\-*%~^<>]|=>|\b(?:return|typeof|case|in|of|delete|void|throw|new|else|do))\s*$')


def lex(s, i=0, close=False):
    """Split JS into parts: ('code', text) ('str', quote, body) ('tpl', [chunk or nested parts]) ('rx', text). close: stop at the } of ${…}"""
    out, buf, depth, n = [], [], 0, len(s)

    def flush():
        if buf:
            out.append(('code', ''.join(buf))); buf.clear()
    tail = ''
    while i < n:
        ch = s[i]
        if s.startswith('//', i):
            j = s.find('\n', i); j = n if j < 0 else j; flush(); out.append(('com', s[i:j])); i = j; continue
        if s.startswith('/*', i):
            j = s.index('*/', i) + 2; flush(); out.append(('com', s[i:j])); i = j; continue
        if ch in '\'"':
            j = i + 1
            while s[j] != ch:
                j += 2 if s[j] == '\\' else 1
            flush(); out.append(('str', ch, s[i + 1:j])); i = j + 1; tail = 'x'; continue
        if ch == '`':
            flush(); parts, j, b = [], i + 1, []
            while s[j] != '`':
                if s[j] == '\\':
                    b.append(s[j:j + 2]); j += 2
                elif s.startswith('${', j):
                    parts.append(''.join(b)); b = []
                    sub, j = lex(s, j + 2, True); parts.append(sub)
                else:
                    b.append(s[j]); j += 1
            parts.append(''.join(b)); out.append(('tpl', parts)); i = j + 1; tail = 'x'; continue
        if ch == '/' and RX_PREV.search(tail[-12:]):
            j, cls = i + 1, False
            while s[j] != '/' or cls:
                if s[j] == '\\':
                    j += 1
                elif s[j] == '[':
                    cls = True
                elif s[j] == ']':
                    cls = False
                j += 1
            j += 1
            while j < n and s[j].isalpha():
                j += 1
            flush(); out.append(('rx', s[i:j])); i = j; tail = 'x'; continue
        if ch == '{':
            depth += 1
        elif ch == '}':
            if close and not depth:
                flush(); return out, i + 1
            depth -= 1
        buf.append(ch); tail = (tail + ch)[-14:]; i += 1
    flush()
    return out, i


INLINE = r'</?(?:b|i|em|strong|kbd)>|<br>'
SEG = re.compile(r'(<(?!/?(?:b|i|em|strong|kbd)>|br>)/?[a-zA-Z][^<>]*>|<!--.*?-->)', re.S)
ATTR = re.compile(r'((?:title|aria-label|placeholder|alt|content|data-tip|data-l|data-t|aria-valuetext)=)("[^"]*"|\'[^\']*\')')


def phrases(text, fn):
    """text of a literal with {n} for inserted values: every Russian phrase goes through fn"""
    def one(x):
        if not NEED(x):
            return x
        m = re.match(r'^(\s*)(.*?)(\s*)$', x, re.S)
        return m[1] + fn(m[2]) + m[3]
    out = []
    for k, p in enumerate(SEG.split(text)):
        if k % 2:
            out.append(ATTR.sub(lambda m: m[1] + m[2][0] + one(m[2][1:-1]) + m[2][-1], p))
            if NEED(ATTR.sub('', p)) and not p.startswith('<!--'):
                out[-1] = one(out[-1]) if out[-1] == p else out[-1]
        else:
            out.append(one(p))
    return ''.join(out)


# {n} inside a tag must not break the tag pattern: values are single private-use characters while we work
PH = lambda k: chr(0xE000 + k)
show = lambda s: re.sub('[\ue000-\uefff]', lambda m: '{%d}' % (ord(m[0]) - 0xE000), s)
hide = lambda s: re.sub(r'\{(\d+)\}', lambda m: PH(int(m[1])), s)


def js(src, fn):
    def emit(parts):
        o = []
        for p in parts:
            if p[0] in ('code', 'com'):
                o.append(p[1])
            elif p[0] == 'rx':
                o.append(fn(p[1], 'rx') if re.search('[А-Яа-яЁё]{3}', re.sub(r'\[[^\]]*\]', '', p[1])) else p[1])
            elif p[0] == 'str':
                b = p[2]
                if NEED(b):
                    b = phrases(b, lambda x: fn(x, p[1]))
                o.append(p[1] + b + p[1])
            else:
                ch, sub = p[1][::2], [emit(x) for x in p[1][1::2]]
                t = ch[0] + ''.join(PH(k) + c for k, c in enumerate(ch[1:]))
                if NEED(t):
                    def f(x):
                        # numbers of the values start from 0 in every phrase
                        ids = []
                        for m in re.findall('[\ue000-\uefff]', x):
                            if m not in ids:
                                ids.append(m)
                        y = x
                        for k, m in enumerate(ids):
                            y = y.replace(m, '{%d}' % k)
                        r = fn(y, '`')
                        return re.sub(r'\{(\d+)\}', lambda m: ids[int(m[1])], r)
                    t = phrases(t, f)
                o.append('`' + re.sub('[\ue000-\uefff]', lambda m: '${' + sub[ord(m[0]) - 0xE000] + '}', t) + '`')
        return ''.join(o)
    return emit(lex(src)[0])


def quote_ok(kk, q):
    if q in ("'", '"'):
        return re.sub(r'(?<!\\)' + q, '\\' + q, kk)
    return kk


def widen(s):
    """[а-яё] in the code means «a Cyrillic letter»: the Kazakh ones too"""
    return s.replace('А-Яа-яЁё', 'А-Яа-яЁё' + KZ).replace('а-яёА-ЯЁ', 'а-яёА-ЯЁ' + KZ).replace('[а-яё]', '[а-яё' + KZ + ']').replace('[^()]*[а-яё]', '[^()]*[а-яё' + KZ + ']')


SRCJS = lambda: [os.path.join(ROOT, 'src', 'js', x.strip()) for x in rd(os.path.join(ROOT, 'src/js/ORDER.txt')).split('\n') if x.strip() and not x.startswith('#')]
GEN = re.compile(r'-data\.js$')


class UI:
    """the page: src/index.html + src/js"""
    def __init__(self):
        self.P = load(os.path.join(KK, 'ui.txt'))[0]; self.miss, self.used = [], set()
        self.E = load(os.path.join(KK, 'extra.txt'))[0]; self.miss_e, self.used_e = [], set()

    def fn(self, name):
        def f(ru, q):
            k = f'[{name}] {ru}'
            key = k if k in self.P else ru
            if key not in self.P:
                if (name, ru) not in self.miss:
                    self.miss.append((name, ru))
                return ru
            self.used.add(key); kk = self.P[key]
            a, b = sorted(set(re.findall(r'\{\d+\}', ru))), sorted(set(re.findall(r'\{\d+\}', kk)))
            if a != b and q != 'rx':
                sys.exit(f'ui.txt: values {a} and {b} differ: {ru[:80]}')
            return kk if q == 'rx' else quote_ok(kk, q)
        return f

    def script(self, path):
        n = os.path.basename(path); s = rd(path)
        if GEN.search(n):   # content of the sections (pairs, situations…): may still be partly Russian, see `todo extra`
            def f(ru, q):
                if ru in self.E:
                    self.used_e.add(ru); return quote_ok(self.E[ru], q)
                if (n, ru) not in self.miss_e:
                    self.miss_e.append((n, ru))
                return ru
            return js(s, f)
        return widen(js(s, self.fn(n)))

    def html(self, s):
        return phrases(s.replace('<html lang="ru">', '<html lang="kk">'), lambda x: self.fn('index.html')(x, 'h'))


# ---------- content: any JSON value ----------
def swap(o, P, miss, used):
    if isinstance(o, str):
        if not CY.search(o):
            return o
        if o in P:
            used.add(o); return P[o]
        miss.append(o); return o
    if isinstance(o, list):
        return [y for y in (swap(x, P, miss, used) for x in o) if y != DROP]
    if isinstance(o, dict):
        return {k: swap(v, P, miss, used) for k, v in o.items()}
    return o


def units(U):
    """a unit speaks Kazakh only when all of it does; the titles of the others come from units/_titles.txt"""
    T = load(os.path.join(KK, 'units', '_titles.txt'))[0]
    out, done, rep = [], [], {}
    for u in U:
        P, A = load(os.path.join(KK, 'units', u['id'] + '.txt')); miss, used = [], set()
        PP = {**T, **P}; v = swap(u, PP, miss, used)
        rep[u['id']] = (list(dict.fromkeys(miss)), [x for x in P if x not in used])
        if miss or not P:
            v = dict(u, sr=T.get(u['sr'], u['sr']), r=T.get(u['r'], u['r']), nokk=1)
        else:
            done.append(u['id'])
            for c in v['c']:
                if c['id'] in A:
                    c['a'] = (c.get('a') or []) + A[c['id']]
        out.append(v)
    return out, done, rep


def data(name, o):
    P = load(os.path.join(KK, name + '.txt'))[0]; miss, used = [], set()
    return swap(o, P, miss, used), list(dict.fromkeys(miss)), [x for x in P if x not in used]


def twins(T):
    """second sentences of the cards: one without Kazakh is left out, the card then shows its own sentence"""
    P = load(os.path.join(KK, 'twins.txt'))[0]; out = {}
    for c, L in T.items():
        good = []
        for t in L:
            miss = []; v = swap(t, P, miss, set())
            if not miss:
                good.append(v)
        if good:
            out[c] = good
    return out


def todo(name):
    if name == 'blocks':
        import blocks_parse
        _, m, dead = data('blocks', blocks_parse.parse()); return [('', x) for x in m], dead
    if name.startswith('twins'):      # twins or twins/4 = of one unit
        import twins_parse
        T = twins_parse.parse(); u = name.partition('/')[2]
        _, m, dead = data('twins', {k: v for k, v in T.items() if not u or twins_parse.CARD[k]['u'] == u}); return [('', x) for x in m], [] if u else dead
    if name == 'verbs':
        _, m, dead = data('verbs', json.load(open(os.path.join(ROOT, 'data', 'verbs.json'), encoding='utf-8'))); return [('', x) for x in m], dead
    if name == 'extra':
        u = UI()
        for p in SRCJS():
            if GEN.search(p):
                u.script(p)
        return u.miss_e, [x for x in u.E if x not in u.used_e]
    if name == 'ui':
        u = UI()
        for p in SRCJS():
            u.script(p)
        for p in sorted(glob.glob(os.path.join(ROOT, 'src/js/pre/*.js'))):
            u.script(p)
        u.html(rd(os.path.join(ROOT, 'src/index.html')))
        seen, out = set(), []
        for f, r in u.miss:
            if r not in seen:
                seen.add(r); out.append((f, r))
        return out, [x for x in u.P if x not in u.used]
    U = json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8'))
    if name == 'units/_titles':
        T = load(os.path.join(KK, 'units', '_titles.txt'))[0]; L = list(dict.fromkeys(x for u in U for x in (u['sr'], u['r']) if CY.search(x)))
        return [('', x) for x in L if x not in T], [x for x in T if x not in L]
    m, dead = units([u for u in U if u['id'] == name.split('/')[-1]])[2][name.split('/')[-1]]
    return [('', x) for x in m], dead


def saved(path):
    """a kept output of `todo`: its numbers stay valid while the phrases are being added in parts"""
    out, f = [], ''
    for l in rd(path).split('\n'):
        if l.startswith('# '):
            f = l[2:]
        elif re.match(r'\d+\t', l):
            out.append((f, l.split('\t', 1)[1].replace('⏎', '\n')))
    return out


def main():
    a = sys.argv[1:] or ['check']
    if a[0] == 'todo':
        L, dead = todo(a[1]); f0 = None
        for i, (f, r) in enumerate(L):
            if f != f0:
                print('#', f); f0 = f
            print(f'{i}\t{esc1(r)}')
        for d in dead:
            print('DEAD', esc1(d))
    elif a[0] == 'set':   # a better Kazakh for pairs that exist: «number<TAB>Kazakh» with the numbers of LIST, or «= Russian» / «> Kazakh» lines
        p = os.path.join(KK, a[1] + '.txt'); new = {}
        if len(a) > 3:
            L = saved(a[3])
            for l in rd(a[2]).split('\n'):
                m = re.match(r'(\d+)[\t ]+(.*)', l)
                if m:
                    new[esc1(L[int(m[1])][1])] = m[2]
        else:
            new = {esc1(k): esc1(v) for k, v in load(a[2])[0].items()}
        out, k, n = [], None, 0
        for l in rd(p).split('\n'):
            if l.startswith('= '):
                k = l[2:]
            elif l.startswith('> ') and k in new:
                l = '> ' + new.pop(k); n += 1
            out.append(l)
        open(p, 'w', encoding='utf-8').write('\n'.join(out)); print('changed', n, 'not found', list(new)[:5])
    elif a[0] == 'add':
        L = todo(a[1])[0] if len(a) < 4 else saved(a[3]); p = os.path.join(KK, ('twins' if a[1].startswith('twins') else a[1]) + '.txt'); new = [];f0 = None
        for l in rd(a[2]).split('\n'):
            if not l.strip():
                continue
            if l.startswith('+ '):
                new.append(l); continue
            m = re.match(r'(\d+)[\t ]+(.*)', l) or sys.exit('no number: ' + l); n, kk = m[1], m[2]; f, r = L[int(n)]
            if f != f0:
                new.append('# ' + f if f else ''); f0 = f
            new += ['= ' + esc1(r), '> ' + kk]
        open(p, 'a', encoding='utf-8').write('\n'.join(x for x in new if x) + '\n')
        print('added', len([x for x in new if x.startswith('> ')]), 'left', len(todo(a[1])[0]))
    else:
        L, dead = todo('ui'); U = json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8')); _, done, rep = units(U)
        for f, r in L[:30]:
            print('no Kazakh:', f, '|', r[:120])
        for d in dead:
            print('the Russian phrase has changed or gone:', d[:100])
        for k, (m, dd) in rep.items():
            if dd or (m and os.path.exists(os.path.join(KK, 'units', k + '.txt'))):
                print(f'unit {k}: {len(m)} phrases without Kazakh, {len(dd)} dead')
        more = [(n, r) for n in ('extra', 'blocks', 'verbs', 'units/_titles') for _, r in todo(n)[0]]
        for n, r in more[:30]:
            print('no Kazakh:', n, '|', r[:120])
        L = L + more
        print(f'interface and sections: {len(L)} missing · units in Kazakh: {len(done)} of {len(U)}')
        sys.exit(1 if L or any(m and os.path.exists(os.path.join(KK, 'units', k + '.txt')) for k, (m, _) in rep.items()) else 0)


if __name__ == '__main__':
    main()
