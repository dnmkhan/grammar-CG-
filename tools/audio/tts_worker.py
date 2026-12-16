import json, sys, os, time
import numpy as np, soundfile as sf, onnxruntime as ort
from kokoro_onnx import Kokoro
wid, nw = int(sys.argv[1]), int(sys.argv[2])
OUT = '/tmp/aud/wav'; os.makedirs(OUT, exist_ok=True)
m = json.load(open('/home/claude/work/build/audio_manifest.json', encoding='utf-8'))
so = ort.SessionOptions(); so.intra_op_num_threads = 1; so.inter_op_num_threads = 1
sess = ort.InferenceSession('/tmp/kok/kokoro-fp32.onnx', sess_options=so, providers=['CPUExecutionProvider'])
k = Kokoro.from_session(sess, '/tmp/kok/voices.bin')
done = 0; t0 = time.time(); adur = 0.0
for i, o in enumerate(m):
    if i % nw != wid: continue
    fn = f"{OUT}/{o['k']}.wav"
    if os.path.exists(fn): continue
    try:
        s, sr = k.create(o['ph'], voice='af_heart', speed=0.9, is_phonemes=True)
    except Exception as e:
        print('ERR', o['k'], o['text'][:60], e, flush=True); continue
    sf.write(fn + '.tmp.wav', s.astype(np.float32), sr, subtype='FLOAT')
    os.replace(fn + '.tmp.wav', fn)
    done += 1; adur += len(s) / sr
    if done % 50 == 0:
        print(f'w{wid} {done} items, audio {adur:.0f}s, elapsed {time.time()-t0:.0f}s', flush=True)
print(f'w{wid} FINISHED {done} items, audio {adur:.0f}s, elapsed {time.time()-t0:.0f}s', flush=True)
