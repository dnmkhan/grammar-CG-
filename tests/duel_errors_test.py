"""«Не путай!» goes where the mistakes are (issue #17): the plan takes the pair whose units had mistakes this week, and after a session
with mistakes one such pair is offered (not while it was trained in the last three days)."""
import os, sys, json, asyncio, datetime
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
U={u['id']:u for u in json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))}
D=json.loads(open(os.path.join(ROOT,'src','js','29-extra-data.js'),encoding='utf-8').read().split('const EXTRA=',1)[1].rstrip().rstrip(';').replace('<\\/','</'))['duels']
A=D[0]; B=next(d for d in D[5:] if not set(d['units'])&set(A['units'])); BU=[u for u in B['units'] if u in U]
cards=[c for u in BU for c in U[u]['c'] if c['y']=='t'][:3]
def state(mx,du=None):
    on={u:{'on':1} for u in set(A['units'])|set(B['units'])}
    return {'c':{c['id']:[T,3,250,2,0,T-3,3.0,5.0] for c in cards},'ut':{u:1 for u in on},'us':on,'vb':{},'vts':0,'m':{'newPerDay':0,'planLen':25,'nd':T,'days':{},'ts':1,'tw':False,'mx':mx,**({'du':du} if du else {})}}
fails=[]
def ok(n,c,info=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else info)
    if not c: fails.append(n)
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        async def page(S,h):
            ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(S))+")")
            pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+h); return ctx,pg
        plan="JSON.parse(localStorage.getItem('egu5.progress.v1')).m.plan.steps.filter(s=>s.k==='duel').map(s=>s.id)[0]"
        for name,mx,want in (('no mistakes: the first pair in turn',[],A['id']),('mistakes in the units of another pair: that pair',[[c['id'],T-1] for c in cards],B['id']),('old mistakes do not count',[[c['id'],T-12] for c in cards],A['id'])):
            ctx,pg=await page(state(mx),'#home'); await pg.wait_for_selector('.plan-home'); await pg.wait_for_timeout(500); g=await pg.evaluate(plan); ok(name,g==want,[g,want]); await ctx.close()
        # #compare (issue #103): one panel with the same pair as the plan, a reason from the data, one main button on the first screen
        panel="(()=>{const p=document.querySelector('.du-rec'),a=p&&p.querySelector('a.btn.pri');return p?{h:a.getAttribute('href'),why:p.querySelector('.small').textContent,bottom:a.getBoundingClientRect().bottom,vh:innerHeight,pri:[...document.querySelectorAll('.btn.pri')].filter(e=>e.getClientRects().length).length}:null})()"
        mx=[[c['id'],T-1] for c in cards]
        for scheme in ('light','dark'):
            ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme=scheme); await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(state(mx)))+")")
            pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+'#home'); await pg.wait_for_selector('.plan-home'); await pg.wait_for_timeout(500)
            g=await pg.evaluate(plan); await pg.goto(APP+'#compare'); await pg.wait_for_selector('.du-card'); r=await pg.evaluate(panel)
            ok(f'{scheme}: the panel shows the pair of the plan',r and g==B['id'] and r['h']=='#compare-'+g,[g,r])
            ok(f'{scheme}: the reason names the mistakes and the units',r and r['why'].startswith('3 ошибки за неделю') and all(u in r['why'] for u in {u for u in BU for c in U[u]['c'] if c in cards}),r and r['why'])
            ok(f'{scheme}: one main button, seen without scrolling',r and r['pri']==1 and r['bottom']<r['vh'],r)
            if scheme=='dark': await pg.screenshot(path=os.path.join(HERE,'shots','compare_rec_dark.png'))
            await ctx.close()
        # trained today: the plan waits, the panel still shows a pair from the same order (not the one just trained)
        S=state(mx,{B['id']:{'d':T,'l':58,'b':58,'n':1}}); S['m']['duLast']=T
        ctx,pg=await page(S,'#compare'); await pg.wait_for_selector('.du-card')
        r=await pg.evaluate(panel); ok('after training the panel is not empty and shows another pair',r and r['h'] not in ('#compare-'+B['id'],None) and r['h'] in ['#compare-'+d['id'] for d in D],r); await ctx.close()
        # nothing started: no panel
        ctx,pg=await page({**state([]),'us':{},'ut':{}},'#compare'); await pg.wait_for_selector('.du-card'); ok('no started pairs: no panel',await pg.evaluate("!document.querySelector('.du-rec')")); await ctx.close()
        async def session(S):
            ctx,pg=await page(S,'#review'); await pg.click('#go'); done={}
            for k in range(60):
                await pg.wait_for_timeout(100); c=await pg.evaluate('window.__eguCur()')
                if not c: break
                if c['y'] in 'gte' and c['a']:
                    bad=c['y']=='t' and k not in done and not any(done.values()); done[k]=bad
                    await pg.fill('#inp','Zebras never sleep' if bad else c['a'][0]); await pg.click('#chk'); await pg.wait_for_timeout(80)
                    if not await pg.query_selector('.fc.flipped') and await pg.query_selector('#chk'): await pg.click('#chk')
                elif await pg.query_selector('.opt'): await pg.click(f'.opt[data-o="{c["k"]}"]')
                else: await pg.click('#flip')
                await pg.click('.sheet [data-primary]')
            await pg.wait_for_selector('.done'); r=await pg.locator('.done a[href^="#compare-"]').count(); return ctx,pg,r
        ctx,pg,r=await session(state([])); ok('after mistakes one pair is offered',r==1,r); await pg.screenshot(path=os.path.join(HERE,'shots','duel_after.png'))
        if r:
            await pg.click('.done a[href^="#compare-"]'); await pg.wait_for_timeout(300); h=await pg.evaluate('location.hash'); ok('it opens a pair of the units with mistakes',bool(set(next(d for d in D if '#compare-'+d['id']==h)['units'])&set(BU)),h)
        await ctx.close()
        ctx,pg,r=await session(state([],{d['id']:{'d':T-1,'l':90,'b':90,'n':1} for d in D})); ok('not when it was trained yesterday',r==0,r); await ctx.close(); await b.close()
    print('errors',fails+errs); return fails+errs
sys.exit(1 if asyncio.run(main()) else 0)
