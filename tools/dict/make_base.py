#!/usr/bin/env python3
"""Makes data/dict-base.json and data/dict-ru.json: the big second layer of the dictionary (content/dict/ is the first, checked layer).
Run by hand only when the sources change; the results are kept in git. See content/dict/README.md for the sources and licences.

  python3 tools/dict/make_base.py DIR     DIR holds: eng-rus.dict.dz/.index, rus-eng.dict.dz/.index (FreeDict / WikDict 2024.11.01)
                                          and wordnet/ (WordNet 3.0 database files)
  needs: pip install wordfreq pymorphy3 pymorphy3-dicts-ru
"""
import collections, glob, gzip, json, os, re, sys
from wordfreq import zipf_frequency as zf
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); SRC = sys.argv[1]
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import dict_parse
A = {c: i for i, c in enumerate('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/')}


def num(s):
    r = 0
    for c in s: r = r * 64 + A[c]
    return r


def load(d):
    raw = gzip.open(f'{SRC}/{d}.dict.dz').read()
    for l in open(f'{SRC}/{d}.index', encoding='utf-8'):
        w, a, z = l.rstrip('\n').split('\t')[:3]
        if not w.startswith('00'): yield w, raw[num(a):num(a) + num(z)].decode('utf-8')


BADL = re.compile(r'\b(obsolete|archaic|dated|rare|historical|dialect\w*|vulgar|offensive|derogatory|ethnic slur|slur|Scotland|Northern England|poetic|nonstandard|Ireland|India|Australia|AAVE|Internet slang|sexual\w*|slang|euphemis\w*|taboo|UK dialect)\b')
RUDE = re.compile(r'(^|[ ,])(хуй|хуё|хуе|пизд|еба|ебл|ёб|бляд|говн|жоп|срат|сука|мудак|пидор|дроч|трах|манда|педик|негр)', re.I)
TECH = re.compile(r'\((?:[^)]*\b)?(nautical|heraldry|cricket|baseball|gambling|music|chess|law|printing|typography|architecture|mathematics|algebra|geometry|set theory|logic|chemistry|physics|geology|mining|botany|zoology|ornithology|hydrology|aviation|military|golf|sports|billiards|snooker|card games|poker|fencing|computing|programming|electronics|engineering|grammar|linguistics|philosophy|astronomy|astrology|biblical|Christianity|Judaism|fishing|hunting|falconry|bowling|basketball|tennis|rugby|soccer|snowboarding|knitting|sewing|carpentry|masonry|rail transport|horse\w*|agriculture|cooking|wine|finance|accounting|economics|theater|film|journalism)\b[^)]*\)')
POS = {'n': 'n', 'v': 'v', 'adj': 'a', 'adv': 'r', 'prep': 'p', 'conjunction': 'c', 'interj': 'i', 'pron': 'd', 'num': 'd', 'numeral': 'd', 'determiner': 'd', 'art': 'd', 'phraseologicalUnit': 'x', 'proverb': 'x', 'properNoun': 'N', 'pn': 'N', 'abbreviation': 'x', 'particle': 'x', 'prefix': None, 'suffix': None, 'symbol': None, 'letter': None}
clean = lambda s: re.sub(r'\s+', ' ', s.replace('\u0301', '')).strip()


def ipa(head):
    """British first: the book and the recordings teach it as the base."""
    v = [x for x in re.findall(r'//([^/]+)//', head) if ';' not in x]
    if not v: return ''
    s = max(v, key=lambda x: (('ə(ɹ)' in x) + ('əʊ' in x) + ('ɒ' in x) + ('ɑː' in x) + ('ː' in x) - ('ɚ' in x) - ('ɝ' in x) - ('oʊ' in x) - ('ʌn' in x and 'ʊ' in head), -v.index(x)))
    return re.sub(r'[.ˌ]?$', '', s.replace('ɹ', 'r').replace('.', '').replace('͡', '').replace('ɡ', 'g').replace('ɛ', 'e').replace('̯', '').replace('oː', 'ɔː').replace('ɚ', 'ə').replace('(r)', '').strip())


def senses(body):
    out, cur = [], None
    for l in body.split('\n'):
        l = l.strip()
        m = re.match(r'^(?:\d+\.\s*)?([А-Яа-яЁё][^A-Za-z]*)$', re.sub(r'\s+\d+\.$', '', l))
        if m and re.search('[а-яё]', l):
            cur = [clean(m[1]), '']; out.append(cur)
        elif l and not re.match(r'^\d+\.$', l) and re.search('[A-Za-z]', l):
            if cur is not None and not cur[1]: cur[1] = l
    return out


def rutr(s):
    s = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', s)          # wiki links left in the source
    seen, o = set(), []
    for x in re.split(r'[,;]\s*', s):
        x = re.sub(r'\s*\([^)]*\)', '', x).strip(' .!?—-')
        k = x.lower().replace('ё', 'е')
        if not x or k in seen or RUDE.search(x) or len(x) > 40 or re.search('[a-zA-Z]', x): continue
        seen.add(k); o.append(x)
    f = {x: zf(x, 'ru') for x in o}
    if any(v >= 2 for v in f.values()): o = [x for x in o if f[x] >= 1.6 or ' ' in x]
    o.sort(key=lambda x: -round(min(f[x], 5.2)))      # common words first, the source's order inside one step
    return o[:4]


def wordnet():
    W = f'{SRC}/wordnet/'; syn, ant = {}, {}
    for p, f in (('n', 'noun'), ('v', 'verb'), ('a', 'adj'), ('r', 'adv')):
        D = {}
        for l in open(W + 'data.' + f, encoding='latin-1'):
            if l[0] == ' ': continue
            t = l.split(' | ')[0].split(' '); n = int(t[3], 16); ws = [re.sub(r'\(\w+\)$', '', t[4 + 2 * i]).replace('_', ' ') for i in range(n)]
            q = 4 + 2 * n; k = int(t[q]); D[t[0]] = (ws, [t[q + 1 + 4 * i:q + 5 + 4 * i] for i in range(k)])
        for l in open(W + 'index.' + f, encoding='latin-1'):
            if l[0] == ' ': continue
            t = l.split(); w = t[0].replace('_', ' '); k = int(t[3]); off = t[6 + k:]; tag = int(t[5 + k])
            s = []; a = []
            for i, o in enumerate(off[:max(1, min(tag, 4))]):
                ws, pt = D[o]
                s += [x for x in ws if x.lower() != w and x not in s]
                for sy, to, _, st in pt:
                    if sy == '!' and st != '0000':
                        i1, i2 = int(st[:2], 16), int(st[2:], 16)
                        if ws[i1 - 1].lower() == w and to in D: a.append(D[to][0][i2 - 1])
            s = sorted([x for x in s if x == x.lower() and zf(x, 'en') >= 2.6], key=lambda x: -zf(x, 'en'))[:12]
            if s: syn[(w, p)] = s
            if a: ant[(w, p)] = a[:3]
    return syn, ant


def main():
    core = dict_parse.parse(); have = {e[0].lower() for e in core['w']}; syn, ant = wordnet()
    base, ip = {}, {}
    for w, t in load('eng-rus'):
        head, _, body = t.partition('\n'); m = re.search(r'<([\w, ]+)>\s*$', head); p = POS.get(m[1].split(',')[0].strip() if m else '', 'x')
        if p is None or not re.match(r"^[A-Za-z][A-Za-z' .-]*$", w): continue
        i = ipa(head)
        if i and w not in ip: ip[w] = i
        z = zf(w, 'en'); mw = ' ' in w or '-' in w
        if z < (2.7 if mw else 1.7) or (p == 'N' and z < 3.2) or re.search(r"\b(dont|cant|wont|im|youre|its raining|whats|peoples|ones)\b", w.lower()) or w.lower() in have and w == w.lower(): continue
        ss = []
        for tr, d in senses(body):
            if BADL.search(d[:90]) and not re.search(r'(transitive|informal)[^)]*\)', d[:30]): continue
            o = rutr(tr)
            if o: ss.append((bool(TECH.search(d[:80])), o, re.sub(r'^\([^)]*\)\s*|\s*\[from[^\]]*\]', '', d)))
        if not ss:                                    # only old meanings: better than nothing, marked
            ss = [(True, rutr(tr), 'устар. ' + re.sub(r'^\([^)]*\)\s*', '', d)) for tr, d in senses(body)[:1] if rutr(tr)]
        ss.sort(key=lambda x: x[0]); used, keep = set(), []
        for _, o, d in ss:
            n = [x for x in o if x not in used]
            if not n: continue
            used |= set(n); d = d.strip(); d = d[0].upper() + d[1:] if d else d; d = d if len(d) <= 72 else re.sub(r'[\s,;:(]+\S*$', '', d[:70]) + '…'
            keep.append([', '.join(n), d])
        if keep: base.setdefault(w, []).append([p, keep[:4]])
    # a synonym is shown only if it shares a Russian translation with the word: WordNet alone gives «mend = touch on»
    st = lambda t: {y.strip().replace('ё', 'е')[:max(4, len(y.strip()) - 3)] for y in t.lower().split(',') if y.strip()}
    RT = collections.defaultdict(set)
    for w, ps in base.items():
        for p, k in ps:
            for x in k: RT[w.lower()] |= st(x[0])
    for w, ps in core['w']:
        for b in ps:
            for x in b[1]: RT[w.lower()] |= st(x[0])
    syn = {k: [y for y in v if RT[y] & RT[k[0]]][:5] for k, v in syn.items()}; ant = {k: [y for y in v if RT[y]] for k, v in ant.items()}
    # the part of speech that is met most often comes first: abandon is a verb before it is a noun (counts of WordNet's tagged texts)
    CN = collections.Counter()
    for l in open(f'{SRC}/wordnet/cntlist.rev', encoding='latin-1'):
        k, _, n = l.split()[:3]; w, _, r = k.partition('%'); CN[w.replace('_', ' '), 'nvaras'[int(r[0]) - 1] if r[0] != '5' else 'a'] += int(n)
    out = []
    for w, ps in base.items():
        g = {}
        for p, k in ps:                               # two etymologies of one part of speech are one block
            g.setdefault(p, []); g[p] += [x for x in k if x[0] not in [y[0] for y in g[p]]]
        out.append([w, ip.get(w, ''), [[p, k[:4]] + ([syn.get((w, p), []), ant.get((w, p), [])] if syn.get((w, p)) or ant.get((w, p)) else []) for p, k in g.items()]])
        out[-1][2].sort(key=lambda b: -CN[w.lower(), b[0]])
    out.sort(key=lambda e: e[0].lower())
    import ipa as RP
    ip = RP.ipa([e[0] for e in out if len(e[0].split()) < 3] + [e[0] for e in core['w']])
    for e in out: e[1] = ip.get(e[0], '')
    json.dump({'v': 1, 'w': out}, open(os.path.join(ROOT, 'data', 'dict-base.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump({w: ip[w] for w in sorted({e[0] for e in core['w']}) if w in ip}, open(os.path.join(ROOT, 'content', 'dict', 'ipa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('base', len(out), os.path.getsize(os.path.join(ROOT, 'data', 'dict-base.json')) // 1024, 'KB')
    # ---- Russian -> English
    RE = collections.defaultdict(lambda: collections.Counter()); tr_of = collections.defaultdict(set)
    for w, _, ps in out:
        for b in ps:
            for si, (s, _) in enumerate(b[1]):
                for x in s.split(', '): tr_of[w].add(x.lower()); RE[x.lower()][w] += 1.2 / (1 + si) + zf(w, 'en') / 5
    for w, t in load('rus-eng'):
        w = clean(w).lower()
        if zf(w, 'ru') < 2 or not re.match('^[а-яё][а-яё -]*$', w): continue
        k = 0
        for l in t.split('\n')[1:]:
            l = re.sub(r'^\d+\.\s*', '', l.strip())
            if not l or re.search('[А-Яа-я]', l): continue
            for x in l.split(', '):
                x = x.strip()
                if re.match(r"^[A-Za-z][A-Za-z' -]{0,30}$", x) and zf(x, 'en') >= 2: k += 1; RE[w][x] += 2.2 / k ** .5 + zf(x, 'en') / 5
    # a much rarer word than its neighbours is no help to a learner: боль = pain, ache, but not «affliction»
    near = lambda a: a[:1] + [x for x in a[1:] if zf(x, 'en') >= max(zf(y, 'en') for y in a[:3]) - 1.7]
    ru = {}
    for w, c in RE.items():
        if RUDE.search(w) or zf(w, 'ru') < (2.4 if ' ' in w else 2): continue
        ru[w.replace('ё', 'е')] = near([x for x, _ in c.most_common(6)])
    # forms of the Russian words that stand in the app itself
    import pymorphy3; M = pymorphy3.MorphAnalyzer(); forms = {}
    txt = ' '.join(open(f, encoding='utf-8').read() for f in glob.glob(ROOT + '/src/js/*.js') + [ROOT + '/data/units.json'] + glob.glob(ROOT + '/content/*.txt'))
    known = set(ru) | {x.replace('ё', 'е') for x in core['ru']} | set(core['inv'])
    for w in {x.lower() for x in re.findall('[А-Яа-яЁё]{2,}', txt)}:
        if w.replace('ё', 'е') in known: continue
        for p in M.parse(w):
            n = p.normal_form
            if n.replace('ё', 'е') in known: forms[w.replace('ё', 'е')] = n.replace('ё', 'е'); break
    json.dump({'v': 1, 'r': dict(sorted(ru.items())), 'f': dict(sorted(forms.items()))}, open(os.path.join(ROOT, 'data', 'dict-ru.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('ru', len(ru), 'forms', len(forms), os.path.getsize(os.path.join(ROOT, 'data', 'dict-ru.json')) // 1024, 'KB')


main()
