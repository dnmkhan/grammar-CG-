import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, ls_answer
import asyncio, json, re
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:8766/index.html'
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))
def norm(t): return re.sub(r'\s+',' ',re.sub(r'\*\*','',t)).strip()
FR={}
for u in U:
    for c in u['c']: FR.setdefault(norm(c['f']),c)
MOCK=open(os.path.join(HERE,'practice_test.py'),encoding='utf-8').read().split('INIT=r"""')[1].split('"""')[0]
async def answer_quiz(pg, max_q=20):
    for _ in range(max_q):
        if await pg.query_selector('#plNext') or await pg.query_selector('.done h2'): return
        await pg.wait_for_selector('#planBox .fr, #plNext',timeout=5000)
        if await pg.query_selector('#plNext'): return
        c=await pg.evaluate('window.__eguCur()')
        if c['y']=='b':
            await answer_tiles(pg,c,'#planBox')
        elif await pg.query_selector('#planBox .opt'):
            await pg.click(f'#planBox .opt[data-o="{c["k"]}"]')
        else:
            await pg.fill('#qin', c['a'][0].replace('**','')); await pg.click('#qchk')
            if await pg.query_selector('#selfOk'): await pg.click('#selfOk')
        await pg.wait_for_selector('#qnext'); await pg.click('#qnext'); await pg.wait_for_timeout(80)

async def answer_tiles(pg,c,box=''):
    for i in range(len(c['w'])):
        await pg.click(f'{box} [data-bp="{i}"]')
    await pg.click(f'{box} #btChk')
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(MOCK)
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        import datetime
        d=datetime.date.today(); t=(d-datetime.date(1970,1,1)).days
        u1=[c['id'] for c in U[0]['c']][:6]; u3=[c['id'] for c in U[2]['c']]
        seed={'c':{**{i:[t-1,3,250,2,0,t-4] for i in u1},**{i:[t+5,6,250,2,0,t-1] for i in u3}},'ut':{'1':1,'3':2},'us':{'1':{'on':1},'3':{'on':1,'sd':[[t-1,7,0]]}},'vb':{},'vts':0,'m':{'newPerDay':15,'days':{},'ts':1,'lastUnit':'3'}}
        await ctx.add_init_script("if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(seed))+");}")
        await pg.goto(BASE+'#home')
        await pg.wait_for_selector('.plan-home')
        await pg.screenshot(path=HERE+'/shots/50_home_plan.png')
        await pg.goto(BASE+'#plan'); await pg.wait_for_selector('.pl-list')
        steps=await pg.eval_on_selector_all('.pl-s b','e=>e.map(x=>x.textContent)'); print('steps:',steps)
        print('details:',await pg.eval_on_selector_all('.pl-s .pl-b .small','e=>e.map(x=>x.textContent)'))
        await pg.screenshot(path=HERE+'/shots/51_plan.png',full_page=True)
        await pg.click('[data-run="0"]')
        for k in range(len(steps)):
            await pg.wait_for_timeout(200)
            title=await pg.inner_text('.pl-run .small'); print('running:',title)
            if 'Новая тема' in title:
                await pg.screenshot(path=HERE+'/shots/52_theory.png')
                for _ in range(60):
                    L=await pg.evaluate('window.__eguLs()')
                    if L['key']=='sum': break
                    if L['k']=='q': await ls_answer(pg)
                    await pg.click('#lsNx')
                assert (await pg.inner_text('#lsNx')).startswith('Дальше по плану'),await pg.inner_text('#lsNx')
                await pg.click('#lsNx'); continue
            if 'Скажи своё' in title:
                await pg.wait_for_selector('#prTask:not([disabled])'); await pg.click('#prTask'); await pg.wait_for_selector('.pr-q')
                await pg.fill('#prIn',"I have lived in Almaty for 2019. I like the city Almaty. I study hard.")
                await pg.click('#prChk'); await pg.wait_for_selector('#plNext',timeout=8000); await pg.click('#plNext'); continue
            if 'Повторяй' in title:
                if await pg.query_selector('#stGo'): await pg.click('#stGo')
                while await pg.query_selector('#shNext'): await pg.click('#shNext'); await pg.wait_for_timeout(30)
                await pg.screenshot(path=HERE+'/shots/52_listen_end.png'); await pg.click('#plNext' if await pg.query_selector('#plNext') else '#shNextSt'); continue
            if any(w in title for w in ('Проверка','Смешанное','Не путай','До «закреплено»')):
                await answer_quiz(pg); await pg.screenshot(path=HERE+'/shots/53_check_done.png',full_page=True)
                print('  notes:',await pg.eval_on_selector_all('.ms-note, .done .small','e=>e.map(x=>x.textContent)'))
                await pg.click('#plNext'); continue
            # card session
            for _ in range(90):
                if await pg.query_selector('#plNext'): break
                c=await pg.evaluate('window.__eguCur()')
                if c and c['y']=='b':
                    await answer_tiles(pg,c,'#planBox')
                elif await pg.query_selector('#planBox .opt'):
                    await pg.click(f'#planBox .opt[data-o="{c["k"]}"]')
                elif await pg.query_selector('#planBox #inp'):
                    await pg.fill('#planBox #inp', c['a'][0].replace('**','')); await pg.click('#planBox #chk')
                elif await pg.query_selector('#planBox #flip'): await pg.click('#planBox #flip')
                await pg.wait_for_selector('#planBox [data-primary]'); await pg.click('#planBox [data-primary]'); await pg.wait_for_timeout(50)
            if not await pg.query_selector('#plNext'):
                print('STALL',await pg.evaluate('window.__eguCur()'),(await pg.inner_text('#planBox'))[:300]); await pg.screenshot(path=HERE+'/shots/stall.png')
            print('  done note:',await pg.eval_on_selector_all('.done p','e=>e.map(x=>x.textContent)'))
            await pg.click('#plNext')
        await pg.wait_for_timeout(300)
        print('final view:',(await pg.inner_text('#app'))[:250].replace('\n',' | '))
        await pg.screenshot(path=HERE+'/shots/54_plan_done.png',full_page=True)
        await pg.goto(BASE+'#home'); await pg.wait_for_selector('.plan-home'); print('home plan:',(await pg.inner_text('.plan-home')).replace('\n',' | ')[:200])
        print('stats:',(await pg.inner_text('.hm-l')).replace('\n',' | ')[:200])
        await pg.goto(BASE+'#u-3'); await pg.wait_for_selector('#msBtn'); print('unit3 pill:',await pg.inner_text('#msBtn'))
        await pg.click('#msBtn'); await pg.wait_for_selector('#msOk'); await pg.screenshot(path=HERE+'/shots/55_ms_modal.png'); await pg.click('#msOk')
        await pg.goto(BASE+'#units'); await pg.wait_for_selector('.urow'); await pg.click('.chip[data-v="done"]'); await pg.wait_for_timeout(200)
        print('mastered list:',await pg.eval_on_selector_all('.urow .num','e=>e.map(x=>x.textContent)'))
        await pg.screenshot(path=HERE+'/shots/56_units.png')
        await b.close()
    print('errors:',errs)
asyncio.run(main())
