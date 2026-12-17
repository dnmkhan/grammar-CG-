"""Daily-plan rhythm: with the default 15-minute plan and a normal review load, a new topic comes at least every
other day and «Скажи своё» too; a skipped step does not count as done; the «без новой темы» note tells the truth."""
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
import asyncio, json, datetime
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:8766/index.html'
MOCK=open(os.path.join(HERE,'practice_test.py'),encoding='utf-8').read().split('INIT=r"""')[1].split('"""')[0]
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))
async def main():
    errs=[]; bad=[]
    def check(name,cond,got):
        print(('ok  ' if cond else 'BAD ')+name,got)
        if not cond: bad.append(name)
    t=(datetime.date.today()-datetime.date(1970,1,1)).days
    # 24 cards due today from units 1–3 (a normal load: on 15 minutes this used to push the new topic out every day)
    due=[c['id'] for u in U[:3] for c in u['c']][:24]
    seed={'c':{i:[t,4,250,2,0,t-5] for i in due},'ut':{k:(t-1)*864e5+i for i,k in enumerate(('1','2','3'))},'us':{k:{'on':1} for k in ('1','2','3')},'vb':{},'vts':0,
          'm':{'newPerDay':15,'days':{},'ts':1,'planLen':15}}
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(MOCK)
        await ctx.add_init_script("if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(seed))+");}")
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(BASE+'#home'); await pg.wait_for_selector('.plan-home')
        plan=lambda m: pg.evaluate('m=>window.__eguPlan(m)', m)
        r=await plan({'nd':t-2,'sd':t-2}); check('new topic due → kept on 15 min',{'rev','theory','cards'}<=set(r['steps']),r)
        r=await plan({'nd':t-1,'sd':t-2}); check('new topic yesterday → consolidation day, honest note',
                                                 'theory' not in r['steps'] and r['nonew']==2 and 'speak' in r['steps'],r)
        r=await plan({'nd':t,'sd':t}); check('new topic already done today → no «без новой темы» note',r['nonew']==0,r)
        # a skipped speaking step keeps its place for tomorrow
        await plan({'nd':t-1,'sd':t-2}); await pg.goto(BASE+'#plan'); await pg.wait_for_selector('.pl-list')
        idx=await pg.evaluate("[...document.querySelectorAll('.pl-s b')].findIndex(x=>x.textContent==='Скажи своё')")
        await pg.click(f'[data-run="{idx}"]'); await pg.wait_for_selector('#plSkip'); await pg.click('#plSkip'); await pg.wait_for_timeout(300)
        sd=await pg.evaluate("JSON.parse(localStorage.getItem('egu5.progress.v1')).m.sd")
        check('skipped speaking is not counted as done',sd==t-2,sd)
        await b.close()
    print('errors:',errs+bad)
    if errs or bad: sys.exit(1)
asyncio.run(main())
