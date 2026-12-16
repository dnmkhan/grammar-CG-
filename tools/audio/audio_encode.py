"""Normalize + pad + encode each generated WAV to MP3 (VBR q5, 24 kHz mono). Runs until all items exist."""
import json, os, subprocess, time, numpy as np, soundfile as sf
M = json.load(open('/home/claude/work/build/audio_manifest.json', encoding='utf-8'))
W, O = '/tmp/aud/wav', '/tmp/aud/mp3'; os.makedirs(O, exist_ok=True)
DUR = '/tmp/aud/dur.json'
dur = json.load(open(DUR)) if os.path.exists(DUR) else {}
def enc(k):
    x, sr = sf.read(f'{W}/{k}.wav', dtype='float32')
    if x.ndim > 1: x = x.mean(axis=1)
    v = x[np.abs(x) > 0.02]
    rms = np.sqrt(np.mean(v ** 2)) if len(v) else 0.05
    g = 10 ** ((-18 - 20 * np.log10(rms + 1e-9)) / 20)
    x = x * g
    # soft limiter for the rare 1-9 sample transients instead of turning the whole phrase down
    t, c = 0.70, 0.90
    a = np.abs(x); over = a > t
    if over.any():
        x[over] = np.sign(x[over]) * (t + (c - t) * np.tanh((a[over] - t) / (c - t)))
    f = int(sr * 0.005); r = np.linspace(0, 1, f, dtype=np.float32)
    x[:f] *= r; x[-f:] *= r[::-1]
    x = np.concatenate([np.zeros(int(sr * 0.06), np.float32), x, np.zeros(int(sr * 0.14), np.float32)])
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    out = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', 'pipe:0',
                          '-c:a', 'libmp3lame', '-q:a', '5', '-f', 'mp3', 'pipe:1'], input=pcm, capture_output=True, check=True).stdout
    open(f'{O}/{k}.mp3.tmp', 'wb').write(out); os.replace(f'{O}/{k}.mp3.tmp', f'{O}/{k}.mp3')
    dur[k] = int(round(len(x) / sr * 1000))
n = 0
while True:
    todo = [o['k'] for o in M if not os.path.exists(f"{O}/{o['k']}.mp3") and os.path.exists(f"{W}/{o['k']}.wav")]
    for k in todo:
        enc(k); n += 1
        if n % 200 == 0: json.dump(dur, open(DUR, 'w'))
    json.dump(dur, open(DUR, 'w'))
    left = sum(1 for o in M if not os.path.exists(f"{O}/{o['k']}.mp3"))
    if left == 0: print('ENCODE DONE', n, flush=True); break
    time.sleep(20)
