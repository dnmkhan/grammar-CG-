import json,sys
U=json.load(open('data/units.json'))
print(type(U).__name__, (list(U.keys())[:8] if isinstance(U,dict) else len(U)))
units=U if isinstance(U,list) else U.get('units')
print(type(units).__name__, (list(units[0].keys()) if isinstance(units,list) else ''))
ids=sys.argv[1:]
for u in units:
    for c in u.get('c',[]):
        if c.get('id') in ids:
            print(u.get('id'), json.dumps(c,ensure_ascii=False)[:1500]); print()
