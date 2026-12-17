"""«Разбор: как думать», step 2 («Подсказка дана — ответь сам») must never show the answer.
For every card with a reasoning note, the hint may not contain any word of the answer that the task itself does not show."""
import os, sys, json, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
from playwright.async_api import async_playwright
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))
IDS=[c['id'] for u in U for c in u['c'] if c['y'] in ('c','g') and len(c.get('x',''))>=12]
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']); pg=await b.new_page()
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://127.0.0.1:8766/index.html#home'); await pg.wait_for_selector('.plan-home')
        r=await pg.evaluate("""ids=>ids.map(id=>{const h=window.__eguHint(id);if(!h)return null;
          const ws=new Set((h.hint.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g)||[]));return{id,hint:h.hint,leak:h.words.filter(w=>ws.has(w))};}).filter(Boolean)""",IDS)
        await b.close()
    leaks=[x for x in r if x['leak']]; hinted=sum(1 for x in r if x['hint'])
    print(f'{len(r)} cards, {hinted} with a hint, {len(leaks)} leaks')
    for x in leaks[:10]: print('LEAK',x)
    if hinted<len(r)*0.7: errs.append('too few hints left: the filter is too strict')
    print('errors:',errs+[x['id'] for x in leaks])
    if leaks or errs: sys.exit(1)
asyncio.run(main())
