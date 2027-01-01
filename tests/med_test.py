"""«Медицинский маршрут», шаг 1: page #med and the scenario «Сбор анамнеза» (issue #19).
Checks: the list shows the scenario and the «Скоро» teasers (390 px, no horizontal scroll); the scenario page links its units;
the session runs the 10 cards med:anam:N through the normal card code (a «Не знаю» card comes back), finishing stores FSRS state
for every card, P.m.msc and the progress line; the cards are written into the unit docs u-<unit> of the db sync and come back from
a remote doc on another device; they never appear in a unit's own lesson; every listed answer is accepted and listed mistakes rejected.
Step 2 (issue #35): the scenario «Назначения и рекомендации» (med:rx:N, units 31–35) is listed, runs, saves and syncs the same way,
and does not mark units 31–35 as started; mustn't / don't have to are never accepted for each other.
Step 3 (issue #36): «Объясняем процедуру» (med:proc:N, passive of units 42–44 + one going to card of unit 20) runs and saves
the same way; units 42–44 and 20 are not started and get no delayed mastery check; passive with the wrong form is rejected.
Issue #123: the list is sorted like «Ситуации» (all units started → due → started → new → finished), the top scenario is .sit-now,
fully visible and readable at 390 px in light and dark, and says why it is first («темы уже начаты» / «к повторению N»)."""
import os, sys, json, re
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, APP
import asyncio
from playwright.async_api import async_playwright

# a fake Claude db: remembers written docs in window.__docs, serves window.__remote on load
DB=r"""(remote)=>{window.__docs={};const col={get:async()=>({docs:Object.entries(remote||{}).map(([k,v])=>({id:k,data:()=>v})),metadata:{fromCache:false}}),
  doc:k=>({set:async v=>{window.__docs[k]=JSON.parse(JSON.stringify(v));}})};
  window.claude={use:async n=>n==='db'?{collection:()=>col}:n==='user'?{id:async()=>'tester'}:null};}"""
IDS=['med:anam:%d'%i for i in range(1,11)]
RX=['med:rx:%d'%i for i in range(1,11)]
PROC=['med:proc:%d'%i for i in range(1,11)]

async def mk(b,remote=None,dark=False,seed=True):
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme='dark' if dark else 'light')
    await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
    await ctx.add_init_script(script='('+DB+')('+json.dumps(remote or {})+')')
    if seed:
        s={'c':{},'ut':{},'us':{'5':{'on':1}},'vb':{},'vts':0,'m':{'newPerDay':15,'days':{},'ts':1}}
        await ctx.add_init_script("if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(s))+");}")
    return ctx

async def answer(pg,right=True):
    cur=await pg.evaluate('window.__eguCur()')
    if not right: await pg.click('#flip' if cur['y']!='c' else '#sdk')
    elif cur['y']=='c': await pg.click(f'.opt[data-o="{cur["k"]}"]')
    else: await pg.wait_for_timeout(90); await pg.fill('#inp',cur['a'][0]); await pg.click('#chk')   # the page puts the cursor to the end 40 ms after the card
    await pg.wait_for_selector('.fc.flipped [data-primary]')
    ok=bool(await pg.query_selector('.fc.flipped .res.ok'))
    await pg.click('.fc.flipped [data-primary]')
    return cur,ok

async def main():
    errs=[]
    def check(name,cond,got=''):
        print(('ok  ' if cond else 'BAD ')+name,got)
        if not cond: errs.append(name)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await mk(b); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#med'); await pg.wait_for_selector('.med-li')
        n=await pg.eval_on_selector_all('a.med-li','e=>e.length'); soon=await pg.eval_on_selector_all('.med-li.soon','e=>e.length')
        check('list: 10 scenarios, nothing promised for later',n==10 and soon==0,(n,soon))
        hrefs=await pg.eval_on_selector_all('a.med-li','e=>e.map(x=>x.getAttribute("href"))'); txt=await pg.inner_text('.med-list')
        check('«Назначения» and «Объясняем процедуру» listed once each, no duplicate «Скоро» teaser',hrefs==['#med/anam','#med/rx','#med/proc','#med/sym','#med/rel','#med/exam','#med/hand','#med/home','#med/er','#med/pain'] and txt.count('Назначения')==1 and txt.count('Объясняем процедуру')==1,(hrefs,txt))
        w=await pg.evaluate('document.documentElement.scrollWidth'); check('no horizontal scroll at 390 px',w<=390,w)
        await pg.screenshot(path=HERE+'/shots/med_list.png',full_page=True)
        # every listed answer is accepted, listed mistakes are not (same rules as cards_audit_test)
        bad=await pg.evaluate("""()=>{const out=[];
          const all=Array.from({length:145},(_,i)=>String(i+1)).flatMap(u=>window.__eguCards(u)).filter(c=>c.id.startsWith('med:'));
          for(const c of all){if(c.y==='c'){if(!(c.k>=0&&c.k<c.o.length))out.push(c.id+' k');continue;}
            for(const a of c.a){const r=window.__eguJudge(c.id,a);if(!r||!r.ok)out.push(c.id+' rejects «'+a+'»');}
            for(const x of (c.w||[])){const r=window.__eguJudge(c.id,x[0]);if(r&&r.ok)out.push(c.id+' accepts mistake «'+x[0]+'»');}}
          return {n:all.length,out};}""")
        check('100 cards registered, answers / mistakes judged right',bad['n']==100 and not bad['out'],bad)
        extra=[("med:anam:5","I have had a fever since Saturday",True),("med:anam:6","have had",True),("med:anam:9","I have broken my leg two years ago.",False),("med:anam:3","How long do you have these headaches?",False),
               ("med:rx:4","You do not have to come on an empty stomach",True),("med:rx:4","You must not come on an empty stomach.",False),
               ("med:rx:10","must not",True),("med:rx:10","don't have to",False),("med:rx:10","needn't",False),("med:rx:3","must",False),
               ("med:rx:6","have to finish",True),("med:rx:9","You'd better stay in bed for two days.",True),("med:rx:8","You must drink more water.",False),
               ("med:proc:1","is sent",True),("med:proc:1","sent",False),("med:proc:1","was sent",False),("med:proc:2","will be checked",True),("med:proc:2","will checked",False),
               ("med:proc:4","The ward is cleaned every day",True),("med:proc:4","The room is cleaned every day.",True),("med:proc:4","Your ward is cleaned every day.",True),("med:proc:4","The room cleans every day.",False),
               ("med:proc:8","A blood test will be done tomorrow morning.",True),("med:proc:5","The stitches will be removed in ten days.",True),
               ("med:proc:6","was taken",True),("med:proc:6","was took",False),("med:proc:6","has been taken",False),
               ("med:proc:8","The blood test will be done tomorrow morning",True),("med:proc:8","The blood test will done tomorrow morning.",False),
               ("med:proc:10","must be kept",True),("med:proc:10","must kept",False),("med:proc:10","must be keeped",False)]
        for cid,v,exp in extra:
            r=await pg.evaluate('([i,v])=>window.__eguJudge(i,v)',[cid,v]); check(f'judge {cid} «{v}» → {exp}',bool(r and r['ok'])==exp,r)
        # the scenario page
        await pg.click('a.med-li'); await pg.wait_for_selector('#mscGo')
        chips=await pg.eval_on_selector_all('.med-units a[href^="#u-"]','e=>e.map(x=>x.getAttribute("href"))')
        check('scenario page links units 5–8 and 11–13',set(chips)=={'#u-5','#u-6','#u-7','#u-8','#u-11','#u-12','#u-13'},chips)
        await pg.click('#mscGo'); await pg.wait_for_selector('#sessBox .fc')
        first,ok=await answer(pg,False); check('«Не знаю» → not counted as right',not ok)
        seen=[first]; i=0
        while i<15 and not await pg.query_selector('#sessBox .done'):
            cur,ok=await answer(pg); seen.append(cur); i+=1
            if not ok: errs.append('typed answer not accepted: '+json.dumps(cur,ensure_ascii=False))
        await pg.wait_for_selector('#sessBox .done')
        check('the «Не знаю» card came back, 11 answers in total',len(seen)==11 and seen.count(first)==2,len(seen))
        check('final screen links back to #med',bool(await pg.query_selector('#sessBox a[href="#med"]')))
        await pg.screenshot(path=HERE+'/shots/med_done.png',full_page=True)
        await pg.wait_for_timeout(1800)
        st=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')"))
        check('FSRS state for all 10 cards',all(k in st['c'] for k in IDS),[k for k in st['c']])
        check('result remembered in P.m.msc',(st['m'].get('msc') or {}).get('anam',{}).get('n')==1,st['m'].get('msc'))
        docs=await pg.evaluate('window.__docs')
        d11=(docs.get('u-11') or {}).get('c',{}); d8=(docs.get('u-8') or {}).get('c',{})
        check('synced: unit doc u-11 holds med:anam:3 and :6','med:anam:3' in d11 and 'med:anam:6' in d11,list(docs))
        check('synced: unit doc u-8 holds med:anam:8 and :10','med:anam:8' in d8 and 'med:anam:10' in d8,list(d8))
        check('unit 11 not marked as started by the scenario',not (st['us'].get('11') or {}).get('on'),st['us'].get('11'))
        await pg.click('#sessBox a[href="#med"]'); await pg.wait_for_selector('a.med-li .med-pr')
        pr=await pg.inner_text('a.med-li[href="#med/anam"] .med-pr'); check('list progress: 10 of 10, last result','10 из 10' in pr and '90%' in pr,pr)
        hrefs=await pg.eval_on_selector_all('a.med-li','e=>e.map(x=>x.getAttribute("href"))')
        check('a finished scenario moves down the list, the next one is on top',hrefs[0]=='#med/rx' and hrefs[-1]=='#med/anam',hrefs)
        await pg.click('a.med-li[href="#med/anam"]'); await pg.wait_for_selector('#mscGo')
        pr=await pg.inner_text('.med-act'); check('scenario page: best result and «Ещё раз»','90%' in pr and 'Ещё раз' in pr,pr)
        # not mixed into a unit's own lesson
        await pg.goto(APP+'#u-11'); await pg.wait_for_selector('[data-t="cards"]')
        await pg.click('[data-t="cards"]'); await pg.wait_for_selector('#tab .fc')
        q=await pg.evaluate('window.__eguQueue()')
        check('unit 11 lesson has no med cards',q and q['mode']=='unit' and len(q['ids'])>5 and not any(x.startswith('med:') for x in q['ids']),q and len(q['ids']))
        # scenario 2 «Назначения и рекомендации» (issue #35): page, full run, progress, units 31–35 stay not started
        await pg.goto(APP+'#med/rx'); await pg.wait_for_selector('#mscGo')
        chips=await pg.eval_on_selector_all('.med-units a[href^="#u-"]','e=>e.map(x=>x.getAttribute("href"))')
        check('rx page links units 31, 32, 33, 35',set(chips)=={'#u-31','#u-32','#u-33','#u-35'},chips)
        intro=await pg.inner_text('.med-in'); check("rx intro explains mustn't vs don't have to","mustn't" in intro and "don't have to" in intro,intro)
        await pg.click('#mscGo'); await pg.wait_for_selector('#sessBox .fc'); i=0
        while i<15 and not await pg.query_selector('#sessBox .done'):
            cur,ok=await answer(pg); i+=1
            if not ok: errs.append('rx answer not accepted: '+json.dumps(cur,ensure_ascii=False))
        await pg.wait_for_selector('#sessBox .done'); await pg.wait_for_timeout(1800)
        check('rx session: 10 answers',i==10,i)
        st=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')"))
        check('FSRS state for all 10 rx cards',all(k in st['c'] for k in RX),[k for k in st['c'] if ':rx:' in k])
        check('rx result in P.m.msc',(st['m'].get('msc') or {}).get('rx',{}).get('l')==100,st['m'].get('msc'))
        check('units 31–35 not marked as started',not any((st['us'].get(u) or {}).get('on') for u in ('31','32','33','34','35')),{u:st['us'].get(u) for u in ('31','32','33','35')})
        docs=await pg.evaluate('window.__docs')
        check('synced: u-32 holds med:rx:1, u-35 holds med:rx:7','med:rx:1' in (docs.get('u-32') or {}).get('c',{}) and 'med:rx:7' in (docs.get('u-35') or {}).get('c',{}),list(docs))
        await pg.goto(APP+'#med'); await pg.wait_for_selector('a.med-li .med-pr')
        prs=await pg.eval_on_selector_all('a.med-li .med-pr','e=>e.map(x=>x.innerText)')
        pr=await pg.inner_text('a.med-li[href="#med/rx"] .med-pr')
        check('list progress for rx: 10 of 10, 100%',len(prs)==10 and '10 из 10' in pr and '100%' in pr,pr)
        await pg.screenshot(path=HERE+'/shots/med_list2.png',full_page=True)
        # scenario 3 «Объясняем процедуру» (issue #36): passive, units 42–44 + 20 stay not started, no early mastery check
        await pg.goto(APP+'#med/proc'); await pg.wait_for_selector('#mscGo')
        chips=await pg.eval_on_selector_all('.med-units a[href^="#u-"]','e=>e.map(x=>x.getAttribute("href"))')
        check('proc page links units 42, 43, 44, 20',set(chips)=={'#u-42','#u-43','#u-44','#u-20'},chips)
        intro=await pg.inner_text('.med-in'); check('proc intro explains the passive','пассив' in intro and 'be + третья форма' in intro,intro)
        await pg.click('#mscGo'); await pg.wait_for_selector('#sessBox .fc'); i=0
        while i<15 and not await pg.query_selector('#sessBox .done'):
            cur,ok=await answer(pg); i+=1
            if not ok: errs.append('proc answer not accepted: '+json.dumps(cur,ensure_ascii=False))
        await pg.wait_for_selector('#sessBox .done'); await pg.wait_for_timeout(1800)
        check('proc session: 10 answers',i==10,i)
        st=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')"))
        check('FSRS state for all 10 proc cards',all(k in st['c'] for k in PROC),[k for k in st['c'] if ':proc:' in k])
        check('proc result in P.m.msc',(st['m'].get('msc') or {}).get('proc',{}).get('l')==100,st['m'].get('msc'))
        pu=('20','42','43','44')
        check('units 42–44 and 20 not marked as started',not any((st['us'].get(u) or {}).get('on') for u in pu),{u:st['us'].get(u) for u in pu})
        check('no delayed mastery check for 42–44 and 20',not any((st['us'].get(u) or {}).get('mc') for u in pu),{u:(st['us'].get(u) or {}).get('mc') for u in pu})
        docs=await pg.evaluate('window.__docs')
        check('synced: u-43 holds med:proc:2, u-20 holds med:proc:7','med:proc:2' in (docs.get('u-43') or {}).get('c',{}) and 'med:proc:7' in (docs.get('u-20') or {}).get('c',{}),list(docs))
        w=await pg.evaluate('document.documentElement.scrollWidth'); check('proc: no horizontal scroll at 390 px',w<=390,w)
        await ctx.close()
        # another device: the progress comes from the remote unit doc, dark theme
        remote={'u-11':{'k':'u-11','ts':5,'c':{'med:anam:3':d11['med:anam:3']},'s':{}}}
        ctx=await mk(b,remote,dark=True,seed=False); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#med/anam'); await pg.wait_for_selector('.med-pr'); await pg.wait_for_timeout(1500)
        st=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')") or '{"c":{}}')
        check('remote unit doc restores the med card state','med:anam:3' in st['c'],list(st['c']))
        pr=await pg.inner_text('.med-pr'); check('progress line after sync: 1 of 10','1 из 10' in pr,pr)
        await pg.screenshot(path=HERE+'/shots/med_dark.png',full_page=True)
        await ctx.close()
        # issue #123: the list is sorted like «Ситуации», the top scenario is highlighted and says why it is first
        await order_checks(b,check,errs)
        await b.close()
    print('errors:',errs)
    if errs: sys.exit(1)

async def top(b,state,dark=False):
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme='dark' if dark else 'light')
    await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
    await ctx.add_init_script("localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(state))+");")
    pg=await ctx.new_page(); await pg.goto(APP+'#med'); await pg.wait_for_selector('a.med-li')
    r=await pg.evaluate("""()=>{const L=[...document.querySelectorAll('a.med-li')],a=L[0],r=a.getBoundingClientRect();
      return {hrefs:L.map(x=>x.getAttribute('href')),now:document.querySelectorAll('.sit-now').length,first:a.classList.contains('sit-now'),
        why:a.querySelector('.med-pr .muted').innerText,seen:r.top>=0&&r.bottom<=innerHeight,bg:getComputedStyle(a).backgroundColor,fg:getComputedStyle(a.querySelector('b')).color,sub:getComputedStyle(a.querySelector('.med-pr .muted')).color,
        big:parseFloat(getComputedStyle(a.querySelector('b')).fontSize)-parseFloat(getComputedStyle(L[1].querySelector('b')).fontSize)}}""")
    return ctx,pg,r

def ratio(a,b):
    def lum(c):
        v=[int(x)/255 for x in re.findall(r'\d+',c)[:3]]; v=[x/12.92 if x<=.03928 else ((x+.055)/1.055)**2.4 for x in v]; return .2126*v[0]+.7152*v[1]+.0722*v[2]
    x,y=sorted((lum(a),lum(b)),reverse=True); return (x+.05)/(y+.05)

async def order_checks(b,check,errs):
    tc=await b.new_context(); t=await tc.new_page(); await t.goto(APP+'#med'); await t.wait_for_selector('a.med-li')
    day=await t.evaluate('Math.floor(Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())/864e5)'); await tc.close()
    on={str(u):{'on':1} for u in (5,6,7,8,11,12,13)}
    base=lambda: {'c':{},'ut':{},'us':dict(on),'vb':{},'vts':0,'m':{'newPerDay':15,'days':{},'ts':1}}
    for dark in (False,True):
        ctx,pg,r=await top(b,base(),dark)
        check(f'units 5–13 started → «Сбор анамнеза» on top, highlighted, «темы уже начаты» (dark={dark})',r['hrefs'][0]=='#med/anam' and r['first'] and r['now']==1 and r['why']=='темы уже начаты',r)
        check(f'top scenario fully visible at 390 px, larger than the others, its text is readable (dark={dark})',r['seen'] and r['bg']!='rgba(0, 0, 0, 0)' and r['big']>=2 and ratio(r['fg'],r['bg'])>=7 and ratio(r['sub'],r['bg'])>=4.5,r)
        await pg.screenshot(path=HERE+'/shots/med_top_%s.png'%('dark' if dark else 'light'))
        await ctx.close()
    # anam finished today, nothing due → it moves down, the started scenario rx (not ready) stays below the ready ones
    s=base(); s['us'].update({'9':{'on':1},'10':{'on':1}})
    s['c']={i:[day+5,5,2.5,1,0,day,5,5] for i in IDS}; s['m']['msc']={'anam':{'b':90,'l':90,'d':day,'n':1}}
    ctx,pg,r=await top(b,s)
    check('anam finished → the next ready scenario «Жалобы и симптомы» is on top',r['hrefs'][0]=='#med/sym' and r['hrefs'].index('#med/anam')<r['hrefs'].index('#med/rx') and r['why']=='темы уже начаты',r)
    await ctx.close()
    # one anam card due for review → anam comes back on top with the reason
    s['c']['med:anam:4']=[day-1,3,2.5,1,1,day-4,3,6]
    ctx,pg,r=await top(b,s)
    check('a card due → anam on top with «к повторению 1»',r['hrefs'][0]=='#med/anam' and r['why']=='к повторению 1',r)
    await pg.click('a.med-li.sit-now'); await pg.wait_for_selector('#mscGo')
    check('the top scenario still opens its page with «Ещё раз»','Ещё раз' in await pg.inner_text('#mscGo'))
    await ctx.close()

asyncio.run(main())
