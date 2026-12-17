import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
import asyncio, json, random, sys
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:8766/index.html'
MOCK=open(os.path.join(HERE,'practice_test.py'),encoding='utf-8').read().split('INIT=r"""')[1].split('"""')[0]
DATE=r"""(()=>{const off=+(localStorage.getItem('__off')||0);const RD=Date;class FD extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off*864e5);}static now(){return RD.now()+off*864e5;}}window.Date=FD;})();"""
ACC=float(sys.argv[3]) if len(sys.argv)>3 else 0.85
random.seed(7)
def ok(): return random.random()<ACC
async def tiles(pg,c,good):
    order=list(range(len(c['w']))) if good else list(reversed(range(len(c['w']))))
    for i in order: await pg.click(f'#planBox [data-bp="{i}"]')
    await pg.click('#planBox #btChk')
async def answer_card(pg,quiz):
    c=await pg.evaluate('window.__eguCur()'); g=ok()
    if c is None: return False
    if c['y']=='b': await tiles(pg,c,g)
    elif await pg.query_selector('#planBox .opt:not([disabled])'):
        if g: await pg.click(f'#planBox .opt[data-o="{c["k"]}"]')
        else: await pg.click(f'#planBox .opt:not([data-o="{c["k"]}"])')
    elif await pg.query_selector('#planBox #qin') or await pg.query_selector('#planBox #inp'):
        sel='#planBox #qin' if quiz else '#planBox #inp'
        await pg.fill(sel, c['a'][0].replace('**','') if g else 'zzz qqq'); await pg.click('#planBox #qchk' if quiz else '#planBox #chk')
    elif await pg.query_selector('#planBox #flip'):
        await pg.click('#planBox #flip'); await pg.wait_for_selector('#planBox [data-g]')
        await pg.click('#planBox [data-g="3"]' if g else '#planBox [data-g="1"]'); return True
    if await pg.query_selector('#planBox #selfNo'): await pg.click('#planBox #selfNo')
    await pg.wait_for_selector('#planBox [data-primary]'); await pg.click('#planBox [data-primary]'); return True
async def run_day(pg,day,log):
    await pg.evaluate(f"localStorage.setItem('__off','{day}')"); await pg.goto(BASE+'#home'); await pg.reload(); await pg.wait_for_selector('.plan-home')
    s0=await pg.evaluate('window.__eguStats()')
    await pg.goto(BASE+'#plan'); await pg.wait_for_selector('.pl-list')
    steps=await pg.eval_on_selector_all('.pl-s b','e=>e.map(x=>x.textContent)')
    mins=await pg.eval_on_selector_all('.pl-s','e=>e.map(x=>(x.innerText.match(/≈ (\\d+) мин/)||[])[1])')
    await pg.click('[data-run="0"]'); n_ans=0
    for k in range(len(steps)+2):
        await pg.wait_for_timeout(150)
        if not await pg.query_selector('.pl-run .small'): break
        title=await pg.inner_text('.pl-run .small')
        if 'Новая тема' in title: await pg.click('#plTh'); continue
        if 'Скажи своё' in title:
            await pg.wait_for_selector('#prTask:not([disabled])'); await pg.click('#prTask'); await pg.wait_for_selector('.pr-q')
            await pg.fill('#prIn',"I have lived here since 2019. I study medicine."); await pg.click('#prChk'); await pg.wait_for_selector('#plNext',timeout=8000); await pg.click('#plNext'); continue
        for _ in range(120):
            if await pg.query_selector('#plNext'): break
            if not await pg.query_selector('#planBox .fc'): await pg.wait_for_timeout(100); continue
            quiz=bool(await pg.query_selector('#planBox #qnext, #planBox #qin, #planBox #qchk, #planBox #qdk')) or bool(await pg.query_selector('#planBox .bt-pool'))
            await answer_card(pg,quiz); n_ans+=1; await pg.wait_for_timeout(30)
        if await pg.query_selector('#plNext'): await pg.click('#plNext')
        else: break
    s1=await pg.evaluate('window.__eguStats()')
    rec={'day':day,'steps':steps,'mins':mins,'answers':n_ans,'due_before':s0['due'],'due_after':s1['due'],'cards':s1['cards'],'mature':s1['mature'],'on':len(s1['on']),'ms':s1['ms'],'ms1':s1['ms1'],'avgR':s1['avgR'],'leech':s1['leech']}
    log.append(rec); print(json.dumps(rec,ensure_ascii=False),flush=True)
async def main():
    d0,d1=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (0,10); errs=[]; log=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':1280,'height':900},storage_state='/tmp/sim_state.json' if d0>0 else None)
        await ctx.add_init_script(MOCK); await ctx.add_init_script(DATE); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(BASE+'#home')
        for day in range(d0,d1):
            try: await run_day(pg,day,log)
            except Exception as e: print('DAY',day,'FAILED',str(e)[:200]); await pg.screenshot(path=f'shots/sim_fail_{day}.png')
        await ctx.storage_state(path='/tmp/sim_state.json')
        st=await pg.evaluate('window.__eguStats()'); import collections
        iv=collections.Counter(min(x,60)//7*7 for x in st['ivls']); print('interval histogram (weeks):',sorted(iv.items()))
        await b.close()
    json.dump(log,open(f'/tmp/sim_{d0}_{d1}.json','w'),ensure_ascii=False)
    print('errors',errs[:10])
    # Pace check: with the default 15-minute plan a learner must keep moving (a new topic about every other day)
    # and must keep speaking (the «Скажи своё» step at least every third day).
    if d0==0 and d1>=8 and log:
        on=log[-1]['on']; sp=sum('Скажи своё' in r['steps'] for r in log)
        print(f'pace: {on} units started in {d1} days, speaking on {sp} days')
        if on<d1//2-1 or sp<d1//3: print('FAIL: the daily plan stalls'); sys.exit(1)
    if errs: sys.exit(1)
asyncio.run(main())
