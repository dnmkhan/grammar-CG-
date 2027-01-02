"""The shell: four places, every page reachable, the practice screen with only the task, the sentence that completes itself, nothing wider than the phone."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from common import CHROME, APP, ls_answer, step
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
        ok('only the task on the screen',not await pg.is_visible('#nav') and not await pg.is_visible('.hdr') and await pg.is_visible('[data-fxx]'))
        await pg.click('[data-fxx]'); await pg.wait_for_selector('.plan-home'); ok('the cross leads home',await pg.is_visible('#nav'))
        # cards: the gap shows the typed text, then the sentence completes itself; the main button does not move
        await pg.evaluate("location.hash='#u-1'"); await step(pg,'cards'); ys=[]; typed=filled=False; sheet=True
        for i in range(14):
            await pg.wait_for_selector('.fc'); c=await pg.evaluate('window.__eguCur()')
            if c['y']=='g' and c['f'].count('___')==1 and not typed:
                await pg.fill('#inp','zzz'); typed=await pg.inner_text('.fr .gap')=='zzz'
                await pg.evaluate("document.activeElement.blur()"); await pg.wait_for_timeout(450); await pg.click('#chk')
                if not await pg.query_selector('.fc.flipped'): await pg.click('#flip')
                filled=await pg.eval_on_selector_all('.fr .gap.fl b',"e=>e.map(x=>x.textContent)")==[c['a'][0].replace('*','')]
            elif c['y']=='c': await pg.click(f".opt[data-o=\"{c['k'] if i%2 else (c['k']+1)%2}\"]")
            else: await pg.click('#flip')
            await pg.wait_for_selector('.fc.flipped'); sheet&=len(await pg.query_selector_all('.sheet [data-primary]'))==1; await pg.evaluate('window.scrollTo(0,0)'); await pg.wait_for_timeout(320)
            ys.append(await pg.evaluate("Math.round(document.querySelector('[data-primary]').getBoundingClientRect().bottom)")) if await pg.query_selector('.act .big[data-primary]') else None
            await pg.click('[data-primary]'); await pg.wait_for_timeout(60)
        ok('the gap shows what is typed',typed); ok('the verdict and the button stand in one sheet',sheet); ok('the sentence completes itself',filled); ok('the main button stays in its place',len(ys)>5 and len(set(ys))==1,ys)
        # a lesson: one thought or one task on the screen, every step of it is shown, the end leads to the cards
        await pg.evaluate("location.hash='#home'"); await pg.wait_for_selector('.plan-home'); await pg.evaluate("location.hash='#u-9'"); await pg.wait_for_selector('#lsGo')
        ids=[x['key'] for x in await pg.evaluate("window.__eguLesson('9')")]; await pg.click('#lsGo'); tall=[]; empty=[]; got=[]
        for _ in range(60):
            L=await pg.evaluate('window.__eguLs()'); got.append(L['key']); n=await pg.eval_on_selector_all('.lsr .fc','e=>e.filter(x=>x.getClientRects().length).map(x=>x.innerText.trim().length)')
            if len(n)!=1 or n[0]<20: empty.append(L['key'])
            tall.append(await pg.evaluate('+(document.documentElement.scrollHeight/innerHeight).toFixed(1)'))
            if L['key']=='sum': break
            if L['k']=='q': await ls_answer(pg)
            await pg.click('#lsNx')
        ok('a lesson shows one step at a time',not empty and len(got)>20,(empty,len(got))); ok('no step of the lesson is lost',got==ids,set(ids)-set(got)); ok('a step is one screen, a few are a little longer',sorted(tall)[len(tall)*3//4]<=1.1 and max(tall)<=1.5,tall)
        await pg.click('#lsNx'); await pg.wait_for_selector('.fc:not(.li)'); ok('the lesson leads to the cards',not await pg.query_selector('.lsr'))
        # «Back» closes the task first, the second «Back» leaves the page
        await pg.go_back(); await pg.wait_for_timeout(300); ok('back from the cards stays in the topic','u-9' in pg.url and await pg.is_visible('.stp') and await pg.is_visible('#nav'),pg.url)
        await step(pg,'theory',False); await pg.click('[data-lm="full"]'); await pg.click('#lsGo'); await pg.click('#lsNx'); await pg.evaluate('window.__eguSoft()'); await pg.wait_for_timeout(150); ok('a background sync does not close the lesson',await pg.query_selector('.lsr') is not None)
        await pg.go_back(); await pg.wait_for_timeout(300); ok('back from a lesson stays in the topic','u-9' in pg.url and not await pg.query_selector('.lsr'))
        await pg.go_back(); await pg.wait_for_timeout(300); ok('then back leaves the topic',pg.url.endswith('#home'),pg.url)
        # the tense trainer never gives the answer first; all 12 tenses open
        await pg.evaluate("location.hash='#tenses'"); await pg.wait_for_selector('#twS'); seen=set(); early=0
        for r in range(3):
            bb=await (await pg.query_selector('#twS')).bounding_box(); await pg.mouse.click(bb['x']+bb['width']*[.2,.5,.8][r],bb['y']+60)
            for c in range(4):
                await pg.click(f'[data-tc="{c}"]'); early+=bool(await pg.query_selector('.tw-en')); await pg.click('#twO'); seen.add(await pg.inner_text('#twA p b'))
        ok('12 tenses, the answer only after the try',len(seen)==12 and not early,(seen,early))
        # the map of 145 topics: a picture, not 145 tiny buttons; the legend stands above it in the same colours
        await pg.evaluate("location.hash='#stats'"); await pg.wait_for_selector('.bmap')
        ok('145 topics on the map',len(await pg.query_selector_all('.bmap .bm-g > span'))==145)
        ok('no buttons inside the map',not await pg.query_selector('.bmap button, .bmap [data-mu]'))
        ok('the legend comes before the map',await pg.evaluate("(()=>{const l=document.querySelector('.bmap .st-leg'),g=document.querySelector('.bmap .bm-g');return !!(l&&g&&(l.compareDocumentPosition(g)&Node.DOCUMENT_POSITION_FOLLOWING))})()"))
        ok('the map tells its counts to a screen reader',await pg.evaluate("(()=>{const g=document.querySelector('.bmap .bm-g');return g.getAttribute('role')==='img'&&/учу 1/.test(g.getAttribute('aria-label'))})()"))
        same="""(()=>{const g=document.querySelector('.bmap .bm-g'),l=document.querySelector('.bmap .st-leg'),bad=[];
          for(const k of ['m','y','l','k','n']){const c=document.createElement('span'),i=document.createElement('i');c.className=k;i.className=k;g.appendChild(c);l.appendChild(i);
            const a=getComputedStyle(c).backgroundColor,b=getComputedStyle(i).backgroundColor;if(a!==b)bad.push([k,a,b]);c.remove();i.remove();}return bad;})()"""
        for th in ['light','dark']:
            await pg.evaluate(f"document.documentElement.setAttribute('data-theme','{th}')"); r=await pg.evaluate(same); ok(f'legend colours = map colours ({th})',not r,r)
        await pg.evaluate("document.documentElement.removeAttribute('data-theme')")
        await b.close()
    print('errors',errs); sys.exit(1 if errs or bad else 0)
asyncio.run(main())
