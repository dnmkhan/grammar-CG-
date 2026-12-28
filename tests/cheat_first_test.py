"""A read topic (#u-N, P.us[N].th) opens its «Теория» as the cheat sheet with one main button on top: «К карточкам» or «Проверить тему».
Before: one global P.m.lmode decided for every topic, so a read topic opened the whole lesson (13,7 screens on #u-1), and the cheat sheet had no main button.
Now: a new topic still opens as the lesson; the chip «Урок» opens the lesson for this topic until you leave it; P.m.lmode is not touched."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP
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
STATE="""()=>({sum:!!document.querySelector('.lsn .ls-sum'),use:!!document.querySelector('#ls-use'),toc:!!document.querySelector('.ls-toc'),
  next:document.querySelectorAll('#lsNext').length,nextT:(document.querySelector('#lsNext')||{}).textContent||'',go:!!document.querySelector('#lsGo'),
  prim:document.querySelectorAll('.lsn [data-primary]').length,open:[...document.querySelectorAll('.lsn button')].some(b=>/полный урок/.test(b.textContent)),
  screens:document.documentElement.scrollHeight/innerHeight,lmode:JSON.parse(localStorage.getItem('egu5.progress.v1')).m.lmode})"""
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        for th in ('light','dark'):
            ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme=th,reduced_motion='reduce'); await ctx.add_init_script(seed())
            pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(APP+'#u-1'); await pg.wait_for_selector('.lsn'); await pg.wait_for_timeout(300)
            s=await pg.evaluate(STATE)
            ok(f'{th}: read #u-1 opens as the cheat sheet',s['sum'] and not s['use'] and not s['toc'],s)
            ok(f'{th}: one main button «К карточкам», no second way into the lesson',s['next']==1 and 'К карточкам' in s['nextT'] and not s['go'] and s['prim']==1 and not s['open'],s)
            await pg.screenshot(path=os.path.join(HERE,'shots',f'cheat_first_{th}.png'),full_page=True)
            # the theory itself ≤ 2,5 screens; with the header, tabs, «Теория прочитана» box and pager the page is 3,2 (was 13,7)
            th_h=await pg.eval_on_selector('.lsn-root','e=>e.getBoundingClientRect().height/innerHeight')
            ok(f'{th}: the theory is at most 2,5 screens, the page at most 3,3 (was 13,7)',th_h<=2.5 and s['screens']<=3.3,(round(th_h,2),round(s['screens'],1)))
            r=await pg.eval_on_selector('#lsNext','e=>e.getBoundingClientRect().bottom'); ok(f'{th}: the main button is on the first screen',r<=844,r)
            await pg.click('[data-lm=full]'); await pg.wait_for_selector('#ls-use')
            s=await pg.evaluate(STATE); ok(f'{th}: the chip «Урок» opens the whole lesson',s['use'] and s['toc'] and s['go'],s)
            await pg.click('.tabs button[data-t="listen"]'); await pg.wait_for_timeout(150); await pg.click('.tabs button[data-t="theory"]'); await pg.wait_for_selector('.lsn')
            ok(f'{th}: the pick stays while you are in the topic',await pg.query_selector('#ls-use') is not None)
            await pg.evaluate("location.hash='#u-2'"); await pg.wait_for_timeout(250)
            s=await pg.evaluate(STATE); ok(f'{th}: a new topic opens as the lesson with «Пройти урок по шагам»',s['use'] and s['go'] and not s['next'],s)
            await pg.evaluate("location.hash='#home'"); await pg.wait_for_timeout(150); await pg.evaluate("location.hash='#u-1'"); await pg.wait_for_selector('.lsn'); await pg.wait_for_timeout(200)
            s=await pg.evaluate(STATE); ok(f'{th}: back on #u-1 it is the cheat sheet again, P.m.lmode untouched',s['sum'] and not s['use'] and s['lmode']=='full',s)
            # #u-27: due for its check
            await pg.evaluate("location.hash='#u-27'"); await pg.wait_for_selector('#lsNext'); await pg.wait_for_timeout(200)
            s=await pg.evaluate(STATE); ok(f'{th}: #u-27 main button «Проверить тему»',s['sum'] and s['next']==1 and 'Проверить тему' in s['nextT'],s)
            h=await pg.eval_on_selector('#lsNext','e=>{const r=e.getBoundingClientRect(),l=parseFloat(getComputedStyle(e).lineHeight)||22;return [r.height,e.scrollHeight,l]}')
            ok(f'{th}: «Проверить тему» in one line',h[0]<=64,h)
            await pg.click('#lsNext'); await pg.wait_for_timeout(400); ok(f'{th}: it starts the check',await pg.evaluate('location.hash')=='#test',await pg.evaluate('location.hash'))
            await ctx.close()
        await b.close()
    print('errors',errs)
    if fails or errs: print('FAILED',fails); sys.exit(1)
    print('CHEAT FIRST OK')
asyncio.run(main())
