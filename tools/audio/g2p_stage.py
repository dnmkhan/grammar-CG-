import json, re, sys, collections
sys.path.insert(0, '.')
from tts_text import speakable
from misaki import en, espeak
g2p = en.G2P(trf=False, british=False, fallback=espeak.EspeakFallback(british=False))
L = g2p.lexicon
known = set(L.golds) | set(L.silvers)
def is_known(w):
    for v in (w, w.lower(), w.capitalize()):
        if v in known: return True
    lw = w.lower()
    for suf in ("'s", "n't", "s", "es", "ed", "d", "ing", "'d", "'ll", "'re", "'ve", "'m"):
        if lw.endswith(suf) and lw[:-len(suf)] in known: return True
    if lw.endswith('ing') and (lw[:-3] + 'e') in known: return True
    if lw.endswith('ied') and (lw[:-3] + 'y') in known: return True
    if lw.endswith('ies') and (lw[:-3] + 'y') in known: return True
    return False
overrides = json.load(open('tts_overrides.json', encoding='utf-8')) if len(sys.argv) > 1 else {}
m = json.load(open('audio_manifest.json', encoding='utf-8'))
oov = collections.Counter(); ex = {}
for o in m:
    say = overrides.get(o['text']) or speakable(o['text'], verb=('verb3' in o['src']))
    o['say'] = say
    ph, toks = g2p(say)
    o['ph'] = ph
    plain = re.sub(r'\[([^\]]+)\]\([^)]*\)', '', say)
    for w in re.findall(r"[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'\-]*", plain):
        w = w.strip("'-")
        if w and not is_known(w):
            oov[w] += 1; ex.setdefault(w, o['text'])
json.dump(m, open('audio_manifest.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('items', len(m), 'max phonemes', max(len(o['ph']) for o in m))
print('OOV', len(oov))
for w, c in sorted(oov.items(), key=lambda x: (-x[1], x[0])): print(f'  {w} ({c}) — {ex[w][:70]}')
