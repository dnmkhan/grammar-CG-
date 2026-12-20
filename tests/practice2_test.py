import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
import asyncio, json
from playwright.async_api import async_playwright
B='http://127.0.0.1:8766/index.html'
async def tab(pg,sel):
    if await pg.query_selector('body.focus'): await pg.click('[data-fxx]')   # the practice screen hides the tabs: leave it first
    await pg.click(sel)
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
        await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:m.type=='error' and 'favicon' not in m.text and errs.append('console: '+m.text))
        await pg.goto(B+'#u-12'); await pg.wait_for_selector('.tabs'); await tab(pg,'.tabs button[data-t="cards"]'); await pg.wait_for_selector('.fc')
        seq=[]
        for i in range(40):
            if not await pg.query_selector('.fc'): break
            ty=(await pg.text_content('.fc .ty span')).strip()
            if i==0: await pg.screenshot(path=HERE+'/shots/aud/n_c0.png')
            inp=await pg.query_selector('#inp')
            if inp:
                pre=await inp.input_value()
                await inp.fill('xx wrong' if i%3==0 else pre)  # wrong answers / unchanged
                await pg.keyboard.press('Enter')
            elif await pg.query_selector('.opt'):
                await pg.click('.opt >> nth=0')
            else:
                await pg.click('#flip')
            await pg.wait_for_selector('.fc.flipped')
            res=(await pg.text_content('.res')) if await pg.query_selector('.res') else 'q'
            if i in (1,4,6): await pg.screenshot(path=f'shots/aud/n_c{i}a.png')
            seq.append((ty[:12],res.strip()[:20]))
            vis=await pg.evaluate("(()=>{const b=document.querySelector('[data-primary]');if(!b)return 'none';const r=b.getBoundingClientRect();return Math.round(r.top)+'-'+Math.round(r.bottom)})()")
            seq[-1]+=(vis,)
            if await pg.query_selector('[data-ov]') and i==2:
                await pg.click('[data-ov] >> nth=0'); await pg.wait_for_timeout(100)
            await pg.click('[data-primary]'); await pg.wait_for_timeout(120)
        for x in seq: print(x)
        await pg.screenshot(path=HERE+'/shots/aud/n_done.png',full_page=True)
        st=await pg.evaluate("()=>{const p=JSON.parse(localStorage.getItem('egu5.progress.v1'));const e=p.us['12'].e;return {e,r:p.us['12'].r,sd:p.us['12'].sd}}")
        print('stats',st)
        # quiz with generated items
        await tab(pg,'.tabs button[data-t="quiz"]'); await pg.wait_for_selector('.fc')
        types=[]
        for i in range(12):
            types.append((await pg.text_content('.fc .ty span')).strip())
            if await pg.query_selector('#qin'):
                await pg.fill('#qin','since'); await pg.keyboard.press('Enter')
            elif await pg.query_selector('.bt-pool'):
                n=await pg.eval_on_selector_all('.bt-pool button.tile','e=>e.length')
                for k in range(n): await pg.click('.bt-pool button.tile >> nth=0')
                await pg.click('#btChk')
            else: await pg.click('.opt >> nth=1')
            await pg.wait_for_selector('.fc.flipped')
            if i==0: await pg.screenshot(path=HERE+'/shots/aud/n_q0.png')
            if await pg.query_selector('#selfNo'): await pg.click('#selfNo')
            await pg.click('[data-primary]'); await pg.wait_for_timeout(80)
        print('quiz types',types)
        await pg.screenshot(path=HERE+'/shots/aud/n_qdone.png',full_page=True)
        # listen modes
        await tab(pg,'.tabs button[data-t="listen"]'); await pg.wait_for_selector('.lmode')
        await pg.click('[data-lm="dict"]'); await pg.wait_for_selector('#dIn')
        await pg.fill('#dIn','I have been working here for six month'); await pg.keyboard.press('Enter'); await pg.wait_for_selector('#dNext')
        await pg.screenshot(path=HERE+'/shots/aud/n_dict.png')
        await pg.click('[data-lm="oral"]'); await pg.wait_for_selector('#oShow'); await pg.click('#oShow'); await pg.wait_for_selector('#oYes'); await pg.screenshot(path=HERE+'/shots/aud/n_oral.png')
        # verbs
        await pg.goto(B+'#verbs'); await pg.wait_for_selector('#vtGo'); await pg.click('#vtGo'); await pg.wait_for_selector('#v2')
        await pg.fill('#v2','went'); await pg.fill('#v3','goed'); await pg.keyboard.press('Enter'); await pg.wait_for_selector('#vnext')
        await pg.screenshot(path=HERE+'/shots/aud/n_verb.png')
        n=await pg.evaluate("VT?VT.list.length:'?'") if False else None
        # keyboard on desktop
        d=await b.new_page(viewport={'width':1280,'height':860}); d.on('pageerror',lambda e:errs.append(str(e)))
        await d.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        await d.goto(B+'#u-30'); await d.wait_for_selector('.tabs'); await d.click('.tabs button[data-t="cards"]'); await d.wait_for_selector('.fc')
        kinfo=[]
        for i in range(6):
            if await d.query_selector('.opt:not([disabled])'): await d.keyboard.press('2')
            elif await d.query_selector('#inp'): await d.fill('#inp','test'); await d.keyboard.press('Enter')
            else: await d.keyboard.press(' ')
            await d.wait_for_selector('.fc.flipped'); 
            if i==1: await d.screenshot(path=HERE+'/shots/aud/n_desk.png')
            await d.keyboard.press('Enter'); await d.wait_for_timeout(100)
            kinfo.append(await d.text_content('.prog span'))
        print('desktop keyboard progress',kinfo)
        await b.close()
    print('errors',errs)
asyncio.run(main())
