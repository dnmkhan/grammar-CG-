import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' and '404' not in m.text else None)
        for uid in ['1','12','28','72','121','123','a2']:
            await pg.goto(f'http://127.0.0.1:8766/index.html#u-{uid}'); await pg.wait_for_selector('.lsn'); await pg.wait_for_timeout(250)
            await pg.screenshot(path=f'shots/60_lesson_{uid}.png',full_page=True)
        # interactions on unit 1
        await pg.goto('http://127.0.0.1:8766/index.html#u-1'); await pg.wait_for_selector('.ccq')
        await pg.click('.ccq[data-q="0"] button[data-o="1"]'); print('ccq feedback:',await pg.inner_text('.ccq[data-q="0"] .ccq-f'))
        await pg.click('.ls-mb'); print('more shown:',await pg.eval_on_selector('.ls-more','e=>!e.hidden'))
        opts=await pg.query_selector_all('.lc[data-c="0"] .opt'); await opts[0].click(); print('quick check:',(await pg.inner_text('.lc[data-c="0"] .lc-f'))[:80])
        vp=pg.viewport_size; await pg.set_viewport_size({'width':1280,'height':900}); await pg.click('.ls-toc a[data-go="ls-mist"]'); await pg.wait_for_timeout(800); print('active toc:',await pg.eval_on_selector('.ls-toc a.on','a=>a.textContent')); await pg.set_viewport_size(vp)
        await pg.click('[data-lm="sum"]'); await pg.wait_for_timeout(200); await pg.screenshot(path=HERE+'/shots/61_cheat.png',full_page=True)
        await pg.click('[data-lm="full"]')
        # all units render without error + diagram count
        n=0
        for uid in [str(i) for i in range(1,146)]+['a'+str(i) for i in range(1,8)]:
            await pg.evaluate("h=>{location.hash=h}",'#u-'+uid); await pg.wait_for_selector('.lsn'); n+=await pg.eval_on_selector_all('.dg','e=>e.length')
        print('diagrams rendered:',n)
        await pg.set_viewport_size({'width':1280,'height':900}); await pg.goto('http://127.0.0.1:8766/index.html#u-9'); await pg.wait_for_selector('.lsn'); await pg.screenshot(path=HERE+'/shots/62_lesson_desktop.png',full_page=False)
        await b.close()
    print('errors:',errs[:5])
asyncio.run(main())
