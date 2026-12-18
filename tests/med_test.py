"""«Медицинский маршрут», шаг 1: page #med and the scenario «Сбор анамнеза» (issue #19).
Checks: the list shows the scenario and the «Скоро» teasers (390 px, no horizontal scroll); the scenario page links its units;
the session runs the 10 cards med:anam:N through the normal card code (a «Не знаю» card comes back), finishing stores FSRS state
for every card, P.m.msc and the progress line; the cards are written into the unit docs u-<unit> of the db sync and come back from
a remote doc on another device; they never appear in a unit's own lesson; every listed answer is accepted and listed mistakes rejected."""
import os, sys, json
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
    else: await pg.fill('#inp',cur['a'][0]); await pg.click('#chk')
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
        check('list: 1 scenario + «Скоро» teasers',n==1 and soon>=2,(n,soon))
        w=await pg.evaluate('document.documentElement.scrollWidth'); check('no horizontal scroll at 390 px',w<=390,w)
        await pg.screenshot(path=HERE+'/shots/med_list.png',full_page=True)
        # every listed answer is accepted, listed mistakes are not (same rules as cards_audit_test)
        bad=await pg.evaluate("""()=>{const out=[];
          const all=['5','6','7','8','11','12','13'].flatMap(u=>window.__eguCards(u)).filter(c=>c.id.startsWith('med:'));
          for(const c of all){if(c.y==='c'){if(!(c.k>=0&&c.k<c.o.length))out.push(c.id+' k');continue;}
            for(const a of c.a){const r=window.__eguJudge(c.id,a);if(!r||!r.ok)out.push(c.id+' rejects «'+a+'»');}
            for(const x of (c.w||[])){const r=window.__eguJudge(c.id,x[0]);if(r&&r.ok)out.push(c.id+' accepts mistake «'+x[0]+'»');}}
          return {n:all.length,out};}""")
        check('10 cards registered, answers / mistakes judged right',bad['n']==10 and not bad['out'],bad)
        extra=[("med:anam:5","I have had a fever since Saturday",True),("med:anam:6","have had",True),("med:anam:9","I have broken my leg two years ago.",False),("med:anam:3","How long do you have these headaches?",False)]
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
        pr=await pg.inner_text('a.med-li .med-pr'); check('list progress: 10 of 10, last result','10 из 10' in pr and '90%' in pr,pr)
        await pg.click('a.med-li'); await pg.wait_for_selector('#mscGo')
        pr=await pg.inner_text('.med-act'); check('scenario page: best result and «Ещё раз»','90%' in pr and 'Ещё раз' in pr,pr)
        # not mixed into a unit's own lesson
        await pg.goto(APP+'#u-11'); await pg.wait_for_selector('[data-t="cards"]')
        await pg.click('[data-t="cards"]'); await pg.wait_for_selector('#tab .fc')
        q=await pg.evaluate('window.__eguQueue()')
        check('unit 11 lesson has no med cards',q and q['mode']=='unit' and len(q['ids'])>5 and not any(x.startswith('med:') for x in q['ids']),q and len(q['ids']))
        await ctx.close()
        # another device: the progress comes from the remote unit doc, dark theme
        remote={'u-11':{'k':'u-11','ts':5,'c':{'med:anam:3':d11['med:anam:3']},'s':{}}}
        ctx=await mk(b,remote,dark=True,seed=False); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#med/anam'); await pg.wait_for_selector('.med-pr'); await pg.wait_for_timeout(1500)
        st=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')") or '{"c":{}}')
        check('remote unit doc restores the med card state','med:anam:3' in st['c'],list(st['c']))
        pr=await pg.inner_text('.med-pr'); check('progress line after sync: 1 of 10','1 из 10' in pr,pr)
        await pg.screenshot(path=HERE+'/shots/med_dark.png',full_page=True)
        await ctx.close(); await b.close()
    print('errors:',errs)
    if errs: sys.exit(1)

asyncio.run(main())
