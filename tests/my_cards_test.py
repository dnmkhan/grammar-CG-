"""Own mistakes as cards: a checked text of «Скажи своё» makes cards by itself, the first review is tomorrow, a card can be
removed and put back, an unknown unit is not marked as started; the card first asks to mend the sentence, then to say it from Russian."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP, step
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
E=lambda w,r,u,t,s,f,ru='': dict(wrong=w,right=r,why='Правило.',unit=u,target=t,sentence=s,fixed=f,ru=ru)
RES=dict(score=70,target_ok='partly',target_note='ок',corrected='x',natural='y',good='',tip='',errors=[
 E('a exam','an exam','72',False,'I have a exam.','I have an exam.','У меня экзамен.'),
 E('go','went','5',True,'Yesterday I go home.','Yesterday I went home.','Вчера я пошёл домой.'),
 E('home','home','5',False,'I like home.','I like home.')])
INIT="window.claude={use:async n=>{if(n!=='sample')return null;const f=async()=>({text:'ok'});f.json=async()=>("+json.dumps(RES)+");return f;}};"
SEED={'c':{},'ut':{'5':1},'us':{'5':{'on':1}},'vb':{},'vts':0,'m':{'newPerDay':15,'days':{},'ts':1,'lastUnit':'5'}}
seed="if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(SEED))+");}"
# the page saves its progress on leaving, so a test change is applied before the next start
PATCH="""{const a=JSON.parse(sessionStorage.getItem('patch')||'null');if(a){sessionStorage.removeItem('patch');const [id,t,r]=a,p=JSON.parse(localStorage.getItem('egu5.progress.v1'));
for(const k in p.c)if(k!==id)delete p.c[k];p.c[id]=[t,r,250,r,0,t-1];localStorage.setItem('egu5.progress.v1',JSON.stringify(p));}}"""
fails=[]
def ok(c,m):
    print(('ok   ' if c else 'FAIL ')+m)
    if not c: fails.append(m)
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        for s in (INIT,seed,PATCH): await ctx.add_init_script(s)
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        on=lambda: pg.eval_on_selector_all('.my-b.on','e=>e.length')
        await pg.goto(APP+'#u-5'); await step(pg,'speak',False); await pg.wait_for_selector('#prTask:not([disabled])'); await pg.click('#prFree'); await pg.wait_for_selector('#prChk:not([disabled])')
        await pg.fill('#prIn','Yesterday I go home. I have a exam. I like home.'); await pg.click('#prChk'); await pg.wait_for_selector('.pr-r')
        ok(await on()==2,'two mistakes are cards at once, a sentence without changes is not')
        await pg.screenshot(path=os.path.join(HERE,'shots','my_cards.png'),full_page=True)
        await pg.wait_for_timeout(400); s=await pg.evaluate("()=>JSON.parse(localStorage.getItem('egu5.progress.v1'))")
        my={u:x['my'][0]['id'] for u,x in s['us'].items() if x.get('my')}
        ok(set(my)=={'5','72'} and all(s['c'][i][0]==T+1 for i in my.values()),'each in its unit, first review tomorrow')
        ok(not s['us']['72'].get('on'),'a unit that is not started stays new: its theory is still ahead')
        await pg.click('.my-b.on >> nth=0'); ok(await on()==1,'a card can be removed'); await pg.click('.my-b:not(.on)'); ok(await on()==2,'and put back')
        async def card(reps):
            await pg.evaluate("a=>sessionStorage.setItem('patch',JSON.stringify(a))",[my['5'],T,reps]); await pg.goto(APP+'#weak'); await pg.reload()
            await pg.wait_for_selector('#wMine'); await pg.click('#wMine'); await pg.wait_for_selector('.fc'); return await pg.evaluate('window.__eguCur()')
        c=await card(0); ok(c['y']=='e' and c['f']=='Yesterday I go home.','first the wrong sentence is mended')
        c=await card(1); ok(c['y']=='t' and c['f']=='Вчера я пошёл домой.','after a success the right one is said from Russian')
        await pg.fill('#inp','Yesterday I went home'); await pg.press('#inp','Enter'); await pg.wait_for_selector('.fc.flipped'); ok(await pg.is_visible('.res.ok'),'and checked')
        await b.close()
    print('errors',errs[:5]); sys.exit(1 if fails or errs else 0)
asyncio.run(main())
