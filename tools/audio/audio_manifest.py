"""Collect every string the trainer can speak (mirrors index.html: exRow, cellHTML,
listenItems, renderSession, verbs, prefs sample) -> build/audio_manifest.json"""
import json, re, collections
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
B = os.path.join(ROOT, 'tools', 'audio')
units = json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8'))
verbs = json.load(open(os.path.join(ROOT, 'data', 'verbs.json'), encoding='utf-8'))
EXTRA = json.loads(open(os.path.join(ROOT, 'src', 'js', '29-extra-data.js'), encoding='utf-8').read().split('const EXTRA=', 1)[1].rstrip().rstrip(';').replace('<\\/', '</'))
_SIT = os.path.join(ROOT, 'src', 'js', '29b-situations-data.js')   # «Ситуация дня» (generated separately by tools/extra_parse.py)
if os.path.exists(_SIT):
    EXTRA['situations'] = json.loads(open(_SIT, encoding='utf-8').read().split('EXTRA.situations=', 1)[1].rstrip().rstrip(';').replace('<\\/', '</'))
PREFS_SAMPLE = "Hello! I've been learning English grammar for three weeks, and it's getting easier."

RX_PAREN = re.compile(r'\s*\((?:not|BrE|AmE)[^)]*\)\s*')
def plain(s): return str(s or '').replace('**', '')
def say_text(s): return RX_PAREN.sub(' ', plain(s)).strip()          # = say() transform
def key_text(t): return re.sub(r'\s+', ' ', t).strip()                # = audKey() normalisation
def fnv(s):
    h = 0x811c9dc5
    for b in s.encode('utf-8'):
        h ^= b; h = (h * 0x01000193) & 0xffffffff
    return format(h, '08x')

items = collections.OrderedDict()   # key_text -> dict
def add(raw, pack, src):
    t = key_text(say_text(raw))
    if not t: return
    if t not in items:
        items[t] = {'text': t, 'pack': pack, 'src': set()}
    items[t]['src'].add(src)

for u in units:
    pk = 'u' + u['id'].lower().zfill(3) if u['id'].isdigit() else 'u' + u['id'].lower()
    for p in u['p']:
        for en, ru in p['e']:
            add(en, pk, 'ex')
        for r in p['x'][1:]:
            for en, ru in r:
                if ru and re.search(r'[a-z]', en, re.I):
                    add(en, pk, 'cell')
    for w, r, why in u['m']:
        add(r, pk, 'mist')
    for c in u['c']:
        full = c.get('full') or (c['a'][0] if c['y'] in ('t', 'e') else None)
        if full:
            add(full, pk, 'card')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import twins_parse
TWINS = twins_parse.parse()   # «близнецы» of cards
UID = {c['id']: u['id'] for u in units for c in u['c']}
for cid, L in TWINS.items():
    for t in L:
        add(t.get('full') or t['a'][0], 'u' + UID[cid].lower().zfill(3), 'twin')
for v in verbs:
    add(v['v1'], 'verbs', 'verb')
    add(v['v1'] + ', ' + v['v2'].replace(' / ', ' or ') + ', ' +
        v['v3'].replace('(AmE ', '(', 1).replace(' / ', ' or '), 'verbs', 'verb3')
add(PREFS_SAMPLE, 'misc', 'prefs')
def fill(q, a):
    s2 = q.replace('___', '' if a == '—' else a, 1); s2 = re.sub(r'\s{2,}', ' ', s2); s2 = re.sub(r'\s+([.,!?])', r'\1', s2)
    return re.sub(r"\s+'(?=[a-z])", "'", s2).strip()
for d in EXTRA['duels']:          # «Не путай!» examples and answers (= fillGap in src/js/30-duels.js)
    for c in d['cols']: add(c['e'][0], 'v6', 'duel')
    for q, o, k, x in d['it']: add(fill(q, o[k]), 'v6', 'duel')
for t in EXTRA['tenses']:         # tense map examples and «Угадай время» sentences
    add(t['e'][0], 'v6', 'tense')
    for g in t['g']: add(g, 'v6', 'tense')
for u in units:
    if u.get('in'): add(u['in']['en'], 'intro', 'intro')
for s in EXTRA.get('situations', []):   # «Ситуация дня»: the partner's lines and the sample answers (src/js/42-situation.js)
    for tr in s['turns']:
        add(tr['l'], 'v6', 'sit')
        for a in tr['a']: add(a, 'v6', 'sit')

out, seen = [], {}
for t, it in items.items():
    k = fnv(t)
    assert k not in seen, ('hash collision', t, seen.get(k))
    seen[k] = t
    out.append({'k': k, 'text': t, 'pack': it['pack'], 'src': sorted(it['src'])})
json.dump(out, open(f'{B}/audio_manifest.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
cnt = collections.Counter(s for o in out for s in o['src'])
print('utterances', len(out), 'packs', len({o['pack'] for o in out}), dict(cnt))
print('chars', sum(len(o['text']) for o in out))
