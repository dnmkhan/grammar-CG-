#!/usr/bin/env python3
"""List phrases the trainer can speak that have no recording in audio/index.json.
   python3 tools/audio/missing.py   -> prints the count and writes tools/audio/missing.json
Phrases without a recording still work (Claude's voice / the system voice), but sound different.
Recording new audio needs the Kokoro model: see tools/audio/README.md (ask Claude to do it)."""
import json, os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(H))
subprocess.run([sys.executable, os.path.join(H, 'audio_manifest.py')], check=True, stdout=subprocess.DEVNULL)
M = json.load(open(os.path.join(H, 'audio_manifest.json'), encoding='utf-8'))
idx = json.load(open(os.path.join(ROOT, 'audio', 'index.json')))['k']
miss = [o for o in M if o['k'] not in idx]
json.dump(miss, open(os.path.join(H, 'missing.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(f'{len(M)} phrases, {len(miss)} without a recording' + (' -> tools/audio/missing.json' if miss else ''))
for o in miss[:10]: print('  ', o['text'][:90])
