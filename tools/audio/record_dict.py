"""Voice of the dictionary: Kokoro bf_emma, British like its transcriptions. Words, expressions and examples → audio/d*.mp3 + audio/dict.json.

    python tools/dict/sounds.py                          # phonemes → /tmp/dxa/items.json
    python tools/audio/record_dict.py 0 2 & python tools/audio/record_dict.py 1 2     # two processes, each its own packs
    python tools/audio/record_dict.py join               # packs and the index
    python tools/audio/record_dict.py new                # a few new words: records only what audio/dict.json lacks, nothing else changes

A clip that is already recorded with the same sounds is taken from /tmp/dxa/clips. Loudness and encoding as in record_missing.py."""
import hashlib, json, os, subprocess, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
T = '/tmp/dxa'; C = f'{T}/clips'; os.makedirs(C, exist_ok=True)
items = json.load(open(f'{T}/items.json', encoding='utf-8')) if sys.argv[1:] != ['new'] else []
VOICE = 'bf_emma'
word = lambda o: ' ' not in o['ph'].strip()
clip = lambda o: f"{C}/{hashlib.sha1((VOICE + o['ph']).encode()).hexdigest()[:16]}"


def encode(x, sr):
    v = x[np.abs(x) > 0.02]; rms = np.sqrt(np.mean(v ** 2)) if len(v) else 0.05
    x = x * 10 ** ((-18 - 20 * np.log10(rms + 1e-9)) / 20)
    t, c = 0.70, 0.90; a = np.abs(x); o = a > t
    if o.any(): x[o] = np.sign(x[o]) * (t + (c - t) * np.tanh((a[o] - t) / (c - t)))
    f = int(sr * 0.005); r = np.linspace(0, 1, f, dtype=np.float32); x[:f] *= r; x[-f:] *= r[::-1]
    x = np.concatenate([np.zeros(int(sr * 0.06), np.float32), x, np.zeros(int(sr * 0.14), np.float32)])
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    mp3 = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-q:a', '6', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', 'pipe:1'], input=pcm, capture_output=True, check=True).stdout
    return mp3, int(round(len(x) / sr * 1000))


def record(w, n):
    import onnxruntime as ort
    from kokoro_onnx import Kokoro
    KD = os.environ.get('KOKORO_DIR', '/tmp/kok'); so = ort.SessionOptions(); so.intra_op_num_threads = 1
    k = Kokoro.from_session(ort.InferenceSession(f'{KD}/kokoro-fp32.onnx', sess_options=so, providers=['CPUExecutionProvider']), f'{KD}/voices.bin')
    t = time.time(); d = 0; todo = [o for i, o in enumerate(sorted(items, key=lambda o: o['text'][-1:] in '.!?')) if i % n == w and not os.path.exists(clip(o) + '.ms')]
    for o in todo:
        s, sr = k.create(o['ph'], voice=VOICE, speed=0.85 if word(o) else 0.92, is_phonemes=True)
        mp3, ms = encode(np.asarray(s, np.float32).reshape(-1).copy(), sr); open(clip(o) + '.mp3', 'wb').write(mp3); open(clip(o) + '.ms', 'w').write(str(ms)); d += 1
        if d % 100 == 0: print(f'{w}: {d}/{len(todo)} {time.time() - t:.0f} s', flush=True)
    print(f'{w}: DONE {d}', flush=True)


def join():
    packs, ix = {}, {}
    have = [o for o in items if os.path.exists(clip(o) + '.ms')]
    if len(have) < len(items): print('not recorded yet:', len(items) - len(have))
    for o in have: packs.setdefault(o['pack'], []).append(o)
    names = sorted(packs)
    for f in os.listdir(f'{ROOT}/audio'):
        if f[0] == 'd' and f.endswith('.mp3'): os.remove(f'{ROOT}/audio/{f}')
    for i, p in enumerate(names):
        off = 0
        with open(f'{ROOT}/audio/{p}.mp3', 'wb') as h:
            for o in packs[p]:
                b = open(clip(o) + '.mp3', 'rb').read(); h.write(b); ix[o['k']] = [i, off, len(b), int(open(clip(o) + '.ms').read())]; off += len(b)
    json.dump({'v': 1, 'voice': 'Kokoro bf_emma', 'p': names, 'k': ix}, open(f'{ROOT}/audio/dict.json', 'w'), separators=(',', ':'))
    print(len(names), 'packs', len(ix), 'clips', sum(os.path.getsize(f'{ROOT}/audio/{p}.mp3') for p in names) // 10**6, 'MB')


def new():
    """Appends to the last pack: old offsets stay, a device with an older copy of the pack fetches it again (audPackLen in 04-speech.js)."""
    sys.path[:0] = [f'{ROOT}/tools/dict', f'{ROOT}/tools']
    import dict_parse, sounds
    from misaki import en, espeak
    from kokoro_onnx import Kokoro
    D = dict_parse.parse(); F = f'{ROOT}/audio/dict.json'; ix = json.load(open(F)); g = en.G2P(trf=False, british=True, fallback=espeak.EspeakFallback(british=True)); line = sounds.liner(g)
    todo = [(w, (sounds.PH.get(w.lower()) or g(w)[0]) + '.') for w, _ in D['w']] + [(p[0], line(p[0]) + '.') for p in D['ph'] if sounds.K(p[0]) not in ix['k']] + [(e, line(e)) for v in D['ex'].values() for _, e, _ in v if sounds.K(e) not in ix['k']]
    todo = [(t, ph) for t, ph in dict(todo).items() if sounds.K(t) not in ix['k']]
    KD = os.environ.get('KOKORO_DIR', '/tmp/kok'); k = Kokoro(f'{KD}/kokoro-fp32.onnx', f'{KD}/voices.bin'); n = len(ix['p']) - 1; fn = f"{ROOT}/audio/{ix['p'][n]}.mp3"
    for t, ph in todo:
        s, sr = k.create(ph, voice=VOICE, speed=0.85 if word({'ph': ph}) else 0.92, is_phonemes=True)
        mp3, ms = encode(np.asarray(s, np.float32).reshape(-1).copy(), sr); ix['k'][sounds.K(t)] = [n, os.path.getsize(fn), len(mp3), ms]
        with open(fn, 'ab') as h: h.write(mp3)
        print(t, ph, ms)
    json.dump(ix, open(F, 'w'), separators=(',', ':'))


if __name__ == '__main__': new() if sys.argv[1] == 'new' else join() if sys.argv[1] == 'join' else record(int(sys.argv[1]), int(sys.argv[2]))
