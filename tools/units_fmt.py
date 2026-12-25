#!/usr/bin/env python3
"""data/units.json is written one card / one section per line, so two people can change different cards without a git conflict
and a diff shows what changed. The build makes it compact again.

  python3 tools/units_fmt.py          rewrite the file in this layout (run it after a script changed the file)
  python3 tools/units_fmt.py --check  exit code 1 when the file is not in this layout
"""
import json, os, sys
F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'units.json')
LISTS = ('p', 'c', 'm', 'cq', 'ru', 'f', 'tip')            # one element per line


def J(x):
    return json.dumps(x, ensure_ascii=False, separators=(',', ':'))


def dumps(units):
    out = []
    for u in units:
        rows = []
        for k, v in u.items():
            rows.append(f'{J(k)}:[\n' + ',\n'.join('  ' + J(x) for x in v) + '\n ]' if k in LISTS and isinstance(v, list) and v else f'{J(k)}:{J(v)}')
        out.append('{\n ' + ',\n '.join(rows) + '\n}')
    return '[\n' + ',\n'.join(out) + '\n]\n'


def main():
    raw = open(F, encoding='utf-8').read(); units = json.loads(raw); new = dumps(units)
    assert json.loads(new) == units
    if '--check' in sys.argv:
        if raw != new:
            sys.exit('data/units.json is not in its line layout: run python3 tools/units_fmt.py')
        return
    open(F, 'w', encoding='utf-8').write(new); print(f'{len(units)} units, {new.count(chr(10))} lines')


if __name__ == '__main__':
    main()
