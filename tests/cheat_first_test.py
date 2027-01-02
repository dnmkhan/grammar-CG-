"""A read topic (#u-N, P.us[N].th) opens as the rule on one page with one main button on top: «Дальше: карточки» or «Проверить тему».
Once one global P.m.lmode decided for every topic, so a read topic opened the whole lesson (13,7 screens on #u-1). Now a new topic opens as the start of its lesson,
«Урок ещё раз» opens that start for this topic until you leave it; P.m.lmode is not touched."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP, step
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
fails=[]
def ok(n,c,info=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else info)
    if not c: fails.append(n)
GOOD=[[T-16,10,10],[T-4,10,9.5]]
def seed():
    # 1: read, cards next · 27: read, consolidated and due for its check · 2: never read
    P={'c':{},'ut':{'1':1,'27':1},'us':{'1':{'on':1,'th':1},'27':{'on':1,'th':1,'md':GOOD,'mc':{'c':1,'n':0,'d':T-1,'l':0}}},'vb':{},'vts':0,
       'm':{'newPerDay':15,'planLen':15,'days':{},'ts':1,'lmode':'full'}}
    return "if(!sessionStorage.getItem('sd')){sessionStorage.setItem('sd','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(P))+")}"
STATE="""()=>({rule:!!document.querySelector('#rule'),les:!!document.querySelector('#lesson'),
  next:document.querySelectorAll('#lsNext').length,nextT:(document.querySelector('#lsNext')||{}).textContent||'',go:!!document.querySelector('#lsGo'),
  prim:[...document.querySelectorAll('#tab .btn.pri')].filter(e=>e.getClientRects().length).length,
  screens:document.documentElement.scrollHeight/innerHeight,lmode:JSON.parse(localStorage.getItem('egu5.progress.v1')).m.lmode})"""
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        for th in ('light','dark'):
            ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme=th,reduced_motion='reduce'); await ctx.add_init_script(seed())
            pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(APP+'#u-1'); await pg.wait_for_selector('#rule'); await pg.wait_for_timeout(300)
            s=await pg.evaluate(STATE)
            ok(f'{th}: read #u-1 opens as the rule on one page',s['rule'] and not s['les'],s)
            ok(f'{th}: one main button «Дальше: карточки»',s['next']==1 and s['nextT'].startswith('Дальше: карточки') and not s['go'] and s['prim']==1,s)
            await pg.screenshot(path=os.path.join(HERE,'shots',f'cheat_first_{th}.png'),full_page=True)
            # everything about the topic is on this page: the cases are folded, so it is about five screens (the long lesson was 13,7)
            ok(f'{th}: the whole rule is at most 5,2 screens',s['screens']<=5.2,round(s['screens'],1))
            r=await pg.eval_on_selector('#lsNext','e=>e.getBoundingClientRect().bottom'); ok(f'{th}: the main button is on the first screen',r<=560,r)
            await pg.click('#rule [data-lm=full]'); await pg.wait_for_selector('#lesson')
            s=await pg.evaluate(STATE); ok(f'{th}: «Урок ещё раз» opens the start of the lesson',s['go'] and not s['rule'] and s['prim']==1,s)
            await step(pg,'listen',False); await step(pg,'theory',False); await pg.wait_for_selector('.lsn')
            ok(f'{th}: the pick stays while you are in the topic',await pg.query_selector('#lesson') is not None)
            await pg.evaluate("location.hash='#u-2'"); await pg.wait_for_timeout(250)
            s=await pg.evaluate(STATE); ok(f'{th}: a new topic opens as the start of its lesson',s['les'] and s['go'] and not s['next'] and not s['rule'],s)
            await pg.evaluate("location.hash='#home'"); await pg.wait_for_timeout(150); await pg.evaluate("location.hash='#u-1'"); await pg.wait_for_selector('.lsn'); await pg.wait_for_timeout(200)
            s=await pg.evaluate(STATE); ok(f'{th}: back on #u-1 it is the rule again, P.m.lmode untouched',s['rule'] and not s['les'] and s['lmode']=='full',s)
            # #u-27: due for its check
            await pg.evaluate("location.hash='#u-27'"); await pg.wait_for_selector('#lsNext'); await pg.wait_for_timeout(200)
            s=await pg.evaluate(STATE); ok(f'{th}: #u-27 main button «Проверить тему»',s['rule'] and s['next']==1 and 'Проверить тему' in s['nextT'],s)
            h=await pg.eval_on_selector('#lsNext','e=>{const r=e.getBoundingClientRect(),l=parseFloat(getComputedStyle(e).lineHeight)||22;return [r.height,e.scrollHeight,l]}')
            ok(f'{th}: «Проверить тему» in one line',h[0]<=64,h)
            await pg.click('#lsNext'); await pg.wait_for_timeout(400); ok(f'{th}: it starts the check',await pg.evaluate('location.hash')=='#test',await pg.evaluate('location.hash'))
            await ctx.close()
        await b.close()
    print('errors',errs)
    if fails or errs: print('FAILED',fails); sys.exit(1)
    print('CHEAT FIRST OK')
asyncio.run(main())
