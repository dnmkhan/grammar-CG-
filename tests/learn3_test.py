import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, step
import asyncio
from playwright.async_api import async_playwright
B='http://127.0.0.1:8766/index.html'
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(B+'#home'); await pg.wait_for_selector('.dg-cta'); await pg.screenshot(path=HERE+'/shots/j/l_home.png')
        await pg.click('.dg-cta .btn.pri'); await pg.wait_for_selector('#dgGo'); await pg.click('#dgGo'); await pg.wait_for_selector('.fc')
        n=0
        while await pg.query_selector('#quizBox .fc'):
            c=await pg.evaluate('window.__eguCur()')
            good = n<22   # know the first part of the book
            if c['y']=='c':
                if good: await pg.click(f'.opt[data-o="{c["k"]}"]')
                else: await pg.click('#qdk')
            else:
                await pg.fill('#qin', c['a'][0].replace('**','') if good else 'zzz'); await pg.click('#qchk')
                if await pg.query_selector('#selfOk'): await pg.click('#selfOk')
            if n==3: await pg.screenshot(path=HERE+'/shots/j/l_diag.png')
            n+=1; await pg.wait_for_timeout(30)
        await pg.wait_for_selector('.dg-lv'); print('diag answered',n,'level',await pg.text_content('.dg-lv'))
        await pg.screenshot(path=HERE+'/shots/j/l_diagdone.png',full_page=True)
        print('start btn:',await pg.text_content('.done .btn.pri'))
        await pg.goto(B+'#plan'); await pg.wait_for_timeout(500); print('plan steps:',(await pg.inner_text('#app'))[300:900].replace(chr(10),' / '))
        await pg.goto(B+'#units'); await pg.wait_for_timeout(500); print('known badges:',await pg.eval_on_selector_all('.ms.msk','e=>e.length'))
        # unit quiz with tiles
        await pg.goto(B+'#u-13'); await step(pg,'quiz'); await pg.wait_for_selector('.fc')
        types=[];shot=False
        for i in range(12):
            c=await pg.evaluate('window.__eguCur()'); types.append(c['y'])
            if c['y']=='b':
                n=await pg.eval_on_selector_all('.bt-pool button.tile','e=>e.length')
                for k in range(n): await pg.click('.bt-pool button.tile >> nth=0')
                if not shot: await pg.screenshot(path=HERE+'/shots/j/l_tiles.png'); shot=True
                await pg.click('#btChk')
            elif c['y']=='c': await pg.click('.opt >> nth=0')
            else: await pg.fill('#qin','x'); await pg.click('#qchk')
            if await pg.query_selector('#selfNo'): await pg.click('#selfNo')
            await pg.click('#qnext'); await pg.wait_for_timeout(30)
        print('unit quiz types',types)
        await pg.click('.fin-m summary:has-text("Не путай")'); print('duel chips:',await pg.eval_on_selector_all('.fin-m a.chip[href^="#compare"]','e=>e.map(x=>x.textContent)'))
        await pg.click('.fin-m a.chip[href^="#compare"] >> nth=0'); await pg.wait_for_selector('.du-cols'); print('duel page:',await pg.text_content('.du-head h1'))
        await pg.goto(B+'#test'); await pg.wait_for_timeout(300); await pg.screenshot(path=HERE+'/shots/j/l_test.png')
        await b.close()
    print('errors',errs)
asyncio.run(main())
