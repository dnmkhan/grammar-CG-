"""The shell: four places, every page reachable, the practice screen with only the task, the sentence that completes itself, nothing wider than the phone."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
t=(datetime.date.today()-datetime.date(1970,1,1)).days
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))
seed={'c':{c['id']:[t-1,3,250,2,0,t-4] for c in U[0]['c'][:6]},'ut':{'1':1},'us':{'1':{'on':1}},'vb':{},'vts':0,'m':{'newPerDay':15,'days':{},'ts':1,'lastUnit':'1'}}
bad=[]
def ok(n,c,x=''):
    print('ok  ' if c else 'FAIL',n,x if not c else '')
    if not c: bad.append(n)
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
        await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(seed))+")")
        await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+'#home'); await pg.wait_for_selector('.plan-home')
        vis="e=>e.filter(x=>x.getClientRects().length).map(x=>x.dataset.r||x.getAttribute('href').slice(1))"
        tabs=await pg.eval_on_selector_all('#nav a',vis); ok('four places on a phone',tabs==['home','units','speak','stats'],tabs)
        wide=[]; seen=set(tabs); allr=await pg.eval_on_selector_all('#nav a','e=>e.map(x=>x.dataset.r)')
        for r in ['home']+allr:
            await pg.evaluate(f"location.hash='#{r}'"); await pg.wait_for_timeout(120)
            seen|=set(await pg.eval_on_selector_all('#strip a',vis))
            w=await pg.evaluate('document.documentElement.scrollWidth')
            if w>360: wide.append((r,w))
        ok('every page is in the menu or in a strip',set(allr)<=seen,set(allr)-seen); ok('nothing is wider than the phone',not wide,wide)
        # the plan starts right from the home page
        await pg.evaluate("location.hash='#home'"); await pg.wait_for_selector('[data-prun]'); await pg.click('.ph-go [data-prun]'); await pg.wait_for_selector('#planBox .fc')
        ok('only the task on the screen',not await pg.is_visible('#nav') and not await pg.is_visible('.hdr') and await pg.is_visible('.fx-x'))
        await pg.click('.fx-x'); await pg.wait_for_selector('.plan-home'); ok('the cross leads home',await pg.is_visible('#nav'))
        # cards: the gap shows the typed text, then the sentence completes itself; the main button does not move
        await pg.evaluate("location.hash='#u-1'"); await pg.wait_for_selector('.tabs'); await pg.click('.tabs button[data-t="cards"]'); ys=[]; typed=filled=False
        for i in range(14):
            await pg.wait_for_selector('.fc'); c=await pg.evaluate('window.__eguCur()')
            if c['y']=='g' and c['f'].count('___')==1 and not typed:
                await pg.fill('#inp','zzz'); typed=await pg.inner_text('.fr .gap')=='zzz'
                await pg.evaluate("document.activeElement.blur()"); await pg.wait_for_timeout(450); await pg.click('#chk')
                if not await pg.query_selector('.fc.flipped'): await pg.click('#flip')
                filled=await pg.eval_on_selector_all('.fr .gap.fl b',"e=>e.map(x=>x.textContent)")==[c['a'][0].replace('*','')]
            elif c['y']=='c': await pg.click(f".opt[data-o=\"{c['k'] if i%2 else (c['k']+1)%2}\"]")
            else: await pg.click('#flip')
            await pg.wait_for_selector('.fc.flipped'); await pg.evaluate('window.scrollTo(0,0)'); await pg.wait_for_timeout(60)
            ys.append(await pg.evaluate("Math.round(document.querySelector('[data-primary]').getBoundingClientRect().bottom)")) if await pg.query_selector('.act .big[data-primary]') else None
            await pg.click('[data-primary]'); await pg.wait_for_timeout(60)
        ok('the gap shows what is typed',typed); ok('the sentence completes itself',filled); ok('the main button stays in its place',len(ys)>5 and len(set(ys))==1,ys)
        await b.close()
    print('errors',errs); sys.exit(1 if errs or bad else 0)
asyncio.run(main())
