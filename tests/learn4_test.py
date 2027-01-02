import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, step, ls_answer
import asyncio
from playwright.async_api import async_playwright
B='http://127.0.0.1:8766/index.html'
INIT=r"""(()=>{const fake=async()=>({text:'ok'});fake.json=async function(p){await new Promise(r=>setTimeout(r,200));
 if(String(p).includes('Explain in Russian'))return {why:'Здесь нужен Present perfect: есть since — точка начала.',tip:'since 2019 — с 2019 года'};
 if(String(p).includes('You check one answer'))return {ok:false,why:'Нужен have lived.',fixed:'I have lived here'};return {};};
 let fin=null,part=null;const dict={onPartial:f=>{part=f},onFinal:f=>{fin=f},onState:()=>{},start:async()=>{setTimeout(()=>fin&&fin({text:window.__say||'hello'}),100)},stop:async()=>{}};
 window.claude={use:async n=>n==='sample'?fake:n==='dictation'?dict:null};})();"""
async def tab(pg,t,start=True):
    if await pg.query_selector('body.focus'): await pg.click('[data-fxx]')   # the practice screen hides the line of steps: leave it first
    await step(pg,t,start)
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); await ctx.add_init_script(INIT); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        # one guess before the rule: the answer without the rule, asked once
        await pg.goto(B+'#u-12'); await pg.wait_for_selector('#lsGo'); keys=[x['key'] for x in await pg.evaluate("window.__eguLesson('12')")]; assert keys.index('guess')+1==keys.index('core'),keys
        await pg.click('#lsGo')
        while (await pg.evaluate('window.__eguLs()'))['key']!='guess':
            if (await pg.evaluate('window.__eguLs()'))['k']=='q': await ls_answer(pg)
            await pg.click('#lsNx')
        await ls_answer(pg,False); t=await pg.inner_text('.sheet'); print('guess:',t.replace('\n',' | ')); assert 'правило впереди' in t
        assert 'guess' not in [x['key'] for x in await pg.evaluate("window.__eguLesson('12')")],'the guess is asked again'
        await pg.screenshot(path=HERE+'/shots/j/v4_pre.png')
        # cards with explain + scheduling
        await tab(pg,'cards'); await pg.wait_for_selector('.fc')
        for i in range(6):
            c=await pg.evaluate('window.__eguCur()')
            if c['y']=='c': await pg.click('#sdk')
            elif await pg.query_selector('#inp'): await pg.fill('#inp','zz'); await pg.click('#chk')
            else: await pg.click('#flip')
            await pg.wait_for_selector('.fc.flipped')
            if await pg.query_selector('#exBtn'):
                await pg.click('#exBtn'); await pg.wait_for_selector('.ai-box.ex'); print('explain:',(await pg.inner_text('.ai-box.ex'))[:80].replace('\n',' '))
                await pg.screenshot(path=HERE+'/shots/j/v4_ex.png'); 
                await pg.click('[data-primary]'); break
            await pg.click('[data-primary]'); await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(500); st=await pg.evaluate("Object.values(JSON.parse(localStorage.getItem('egu5.progress.v1')).c).slice(0,3)")
        print('card states:',st)
        # oral speak check
        await tab(pg,'listen',False); await pg.click('[data-lm="oral"]'); await pg.click('#stGo'); await pg.wait_for_selector('#oMic')
        await pg.evaluate("window.__say='I have lived here since 2019'"); await pg.click('#oMic'); await pg.wait_for_timeout(500)
        print('recognised:',await pg.input_value('#oIn')); await pg.click('#oChk'); await pg.wait_for_selector('#oNext'); print('oral verdict:',await pg.text_content('.res'))
        await pg.screenshot(path=HERE+'/shots/j/v4_oral.png')
        # stats
        await pg.goto(B+'#stats'); await pg.wait_for_selector('.st-grid'); await pg.screenshot(path=HERE+'/shots/j/v4_stats.png',full_page=True)
        print('stats keys:',await pg.eval_on_selector_all('.st-k b','e=>e.map(x=>x.textContent)'))
        await pg.goto(B+'#review'); await pg.wait_for_timeout(400); print('review:',(await pg.inner_text('#app'))[:120].replace('\n',' | '))
        await pg.goto(B+'#prefs'); await pg.wait_for_selector('[data-rt]'); await pg.click('[data-rt="0.95"]'); await pg.wait_for_timeout(500); print('retention:',await pg.evaluate("JSON.parse(localStorage.getItem('egu5.progress.v1')).m.retention"))
        await b.close()
    print('errors',errs)
asyncio.run(main())
