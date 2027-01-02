import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
import asyncio, json
from playwright.async_api import async_playwright
BASE = 'http://127.0.0.1:8766/index.html'
U = json.load(open(os.path.join(ROOT,'data','units.json'), encoding='utf-8'))
JS_KEYS = r"""async () => {
  const fnv32=s=>{const b=new TextEncoder().encode(s);let h=0x811c9dc5;for(let i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,0x01000193)>>>0;}return h.toString(16).padStart(8,'0');};
  const sayText=t=>String(t||'').replace(/\*\*/g,'').replace(/\s*\((?:not|BrE|AmE)[^)]*\)\s*/g,' ').trim();
  if(!window.__idx){window.__idx=(await (await fetch('audio/index.json')).json()).k;}
  const out={n:0,miss:[]};
  for(const b of document.querySelectorAll('[data-say]')){const t=sayText(b.dataset.say);if(!t)continue;out.n++;if(!window.__idx[fnv32(t.replace(/\s+/g,' ').trim())])out.miss.push(t);}
  return out;}"""
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '#home'); await pg.wait_for_selector('.v6-tiles')
        total = 0; miss = []
        for u in U:
            await pg.evaluate("h=>{location.hash=h}", '#u-' + u['id'].lower())
            await pg.wait_for_function("id=>document.querySelector('h1')&&document.body.innerText.includes(id)", arg=('Unit ' + u['id']) if u['id'].isdigit() else ('Приложение ' + u['id'][1:]), timeout=5000)
            await pg.wait_for_timeout(30)
            # the start of the lesson, then the whole rule on one page
            r = await pg.evaluate(JS_KEYS); total += r['n']; miss += r['miss']
            await pg.click('#lesson [data-lm="sum"]'); await pg.wait_for_selector('#rule')
            r = await pg.evaluate(JS_KEYS); total += r['n']; miss += r['miss']
            # «Аудио»: every phrase of the player
            await pg.click('.stp button[data-t="listen"]'); await pg.click('#stGo'); await pg.wait_for_timeout(30)
            r = await pg.evaluate(JS_KEYS); total += r['n']; miss += r['miss']
            await pg.click('.fx-x'); await pg.click('.stp button[data-t="theory"]')
        await pg.goto(BASE + '#verbs'); await pg.wait_for_selector('.vt'); await pg.click('#vAll'); await pg.wait_for_timeout(200)
        r = await pg.evaluate(JS_KEYS); total += r['n']; miss += r['miss']
        print('speaker buttons checked:', total, ' without a recording:', len(miss), miss[:5])
        await b.close()
    print('errors:', errs)
asyncio.run(main())
