"""Record every phrase that `missing.py` lists and add it to the audio packs, in one step.

    python3 tools/audio/missing.py                 # writes tools/audio/missing.json
    python3.12 tools/audio/record_missing.py       # needs kokoro-onnx, misaki[en], soundfile, numpy, ffmpeg

Same voice and processing as the original recording (Kokoro af_heart, speed 0.9, −18 dB RMS, soft limiter,
60 ms lead / 140 ms tail, MP3 VBR q5). Each phrase is appended to the end of its pack (`audio/<pack>.mp3`;
a pack named `intro` → `intro.mp3`, unit packs use their manifest name) and its key is written to
`audio/index.json` as [pack number, byte offset, byte length, duration ms]. Model files: $KOKORO_DIR
(default /tmp/kok) with kokoro-fp32.onnx and voices.bin.
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from tts_text import speakable
from kokoro_onnx import Kokoro
from misaki import en, espeak

KD = os.environ.get('KOKORO_DIR', '/tmp/kok')
miss = json.load(open(os.path.join(HERE, 'missing.json'), encoding='utf-8'))
if not miss: sys.exit('nothing to record')
over = json.load(open(os.path.join(HERE, 'tts_overrides.json'), encoding='utf-8'))
g2p = en.G2P(trf=False, british=False, fallback=espeak.EspeakFallback(british=False))
k = Kokoro(os.path.join(KD, 'kokoro-fp32.onnx'), os.path.join(KD, 'voices.bin'))
IX = os.path.join(ROOT, 'audio', 'index.json'); ix = json.load(open(IX, encoding='utf-8'))

def encode(x, sr):
    if x.ndim > 1: x = x.mean(axis=1)
    v = x[np.abs(x) > 0.02]; rms = np.sqrt(np.mean(v ** 2)) if len(v) else 0.05
    x = x * 10 ** ((-18 - 20 * np.log10(rms + 1e-9)) / 20)
    t, c = 0.70, 0.90; a = np.abs(x); o = a > t
    if o.any(): x[o] = np.sign(x[o]) * (t + (c - t) * np.tanh((a[o] - t) / (c - t)))
    f = int(sr * 0.005); r = np.linspace(0, 1, f, dtype=np.float32); x[:f] *= r; x[-f:] *= r[::-1]
    x = np.concatenate([np.zeros(int(sr * 0.06), np.float32), x, np.zeros(int(sr * 0.14), np.float32)])
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    mp3 = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', 'pipe:0',
                          '-c:a', 'libmp3lame', '-q:a', '5', '-f', 'mp3', 'pipe:1'], input=pcm, capture_output=True, check=True).stdout
    return mp3, int(round(len(x) / sr * 1000))

def save(): json.dump(ix, open(IX, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
done = 0
for o in miss:
    if o['k'] in ix['k']: continue
    say = over.get(o['text']) or speakable(o['text'], verb=('verb3' in o.get('src', [])))
    ph, _ = g2p(say)
    s, sr = k.create(ph, voice='af_heart', speed=0.9, is_phonemes=True)
    mp3, ms = encode(np.asarray(s, np.float32), sr)
    pack = o['pack']   # a new theme gets a pack of its own: the phone loads a whole pack for one phrase
    if pack not in ix['p']: ix['p'].append(pack)
    fn = os.path.join(ROOT, 'audio', pack + '.mp3'); off = os.path.getsize(fn) if os.path.exists(fn) else 0
    with open(fn, 'ab') as fh: fh.write(mp3)
    ix['k'][o['k']] = [ix['p'].index(pack), off, len(mp3), ms]
    done += 1
    if done % 50 == 0: save()   # a long run may be interrupted: what is recorded stays usable
    print(f"recorded {o['k']} {ms} ms → {pack}.mp3: {o['text']}")
save()
