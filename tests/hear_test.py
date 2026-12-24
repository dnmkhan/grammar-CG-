"""«Слышу сокращения» (#hear): the text is hidden until the answer, everything is recorded, keys work, missed phrases come first, the result is kept, closing."""
import asyncio, json, os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
SH=os.path.join(HERE,'shots')+'/'; os.makedirs(SH,exist_ok=True); bad=[]
def ok(c,n,x=''):
    print('ok  ' if c else 'FAIL',n,'' if c else x)
    if not c: bad.append(n)
D=json.loads(open(os.path.join(HERE,'..','src','js','29d-hear-data.js'),encoding='utf-8').read().split('EXTRA.hear=',1)[1].rstrip().rstrip(';'))
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']); ctx=await b.new_context(viewport={'width':390,'height':844}); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await ctx.add_init_script("(()=>{window.__pl=0;const o=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!/^data:/.test(this.src))window.__pl++;return o.call(this)}})()")
        await pg.goto(APP+'#speak'); await pg.click('a[href="#hear"]'); await pg.click('#hrGo'); await pg.wait_for_selector('.opt'); await pg.wait_for_function('__pl>0',timeout=9000)
        t=await pg.inner_text('#app'); ok(not any(x['s'].replace('**','') in t for x in D),'the text is hidden before the answer',t[:200]); ok(await pg.evaluate("document.body.classList.contains('focus')"),'only the task is on the screen'); await pg.screenshot(path=SH+'hear.png')
        seen=[]; right={x['o'][0]+'|'+x['o'][1]:x for x in D}
        for i in range(10):
            o=await pg.eval_on_selector_all('.opt','e=>e.map(x=>[x.dataset.h,x.querySelector("span").textContent])'); g='1' if i<3 else '0'; await pg.keyboard.press(str([k for k,_ in o].index(g)+1)); await pg.wait_for_selector('.sheet .res')
            seen.append((await pg.inner_text('.sheet .full')).strip()); ok(('Верно' in await pg.inner_text('.res'))==(g=='0'),f'answer {i+1}')
            if i==0: await pg.screenshot(path=SH+'hear2.png')
            await pg.keyboard.press('Enter')
        await pg.wait_for_selector('.done .acc'); ok('7 / 10' in await pg.inner_text('.done'),'the result'); ok(len(set(seen))==10,'ten different phrases')
        await pg.click('#hrGo'); two=[]
        for i in range(10):
            await pg.click('.opt[data-h="0"]'); await pg.wait_for_selector('.sheet .full'); two.append((await pg.inner_text('.sheet .full')).strip()); await pg.click('#hrN')
        ok(set(seen[:3])<=set(two) and not set(seen[3:])&set(two),'missed phrases come back first, known ones later',(seen,two))
        await pg.wait_for_timeout(500); hr=json.loads(await pg.evaluate("window.__eguFlush&&window.__eguFlush(),localStorage.getItem('egu5.progress.v1')"))['m'].get('hr',{}); ok(len(hr)==17 and all(v>1e12 for v in hr.values()),'results are kept',hr)
        await pg.click('#hrGo'); await pg.wait_for_selector('.fx-x'); await pg.click('.fx-x'); await pg.wait_for_selector('h1'); ok(await pg.evaluate("location.hash")=='#hear' and not await pg.query_selector('.opt'),'the cross closes the training')
        miss=await pg.evaluate("async L=>{await fetch('audio/index.json');return L.filter(t=>!window.__eguAud(t))}",[x['s'] for x in D]); ok(not miss,'all phrases are recorded',miss); await b.close()
    print('errors',errs)
    if bad or errs: sys.exit(1)
    print('HEAR OK')
asyncio.run(main())
