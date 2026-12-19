import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
import asyncio
from playwright.async_api import async_playwright
B='http://127.0.0.1:8766/index.html'
INIT=r"""(()=>{const fake=async()=>({text:'ok'});fake.json=async function(p){window.__p=(window.__p||[]).concat([String(p).slice(0,60)]);await new Promise(r=>setTimeout(r,300));
 if(String(p).includes('You check one answer'))return {ok:true,why:'Так тоже правильно: Present perfect передаёт результат.',fixed:'same'};return {};};
 window.claude={use:async n=>n==='sample'?fake:null};
 // the order of cards is random: with the usual 15 new cards a day nothing may be left for the review page
 if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',JSON.stringify({c:{},ut:{},us:{},vb:{},vts:0,m:{newPerDay:40,days:{},ts:1}}));})();"""
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(INIT); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(B+'#u-7'); await pg.wait_for_selector('.tabs'); await pg.click('.tabs button[data-t="cards"]'); await pg.wait_for_selector('.fc')
        for i in range(20):
            c=await pg.evaluate('window.__eguCur()')
            if c['y']=='t': break
            if await pg.query_selector('.opt'): await pg.click(f'.opt[data-o="{c["k"]}"]')
            elif await pg.query_selector('#inp'): await pg.fill('#inp',c['a'][0].replace('**','')); await pg.click('#chk')
            else: await pg.click('#flip')
            await pg.click('[data-primary]'); await pg.wait_for_timeout(60)
        print('translation card:',c['f'])
        await pg.fill('#inp','I already did my homework so I am free now'); await pg.click('#chk')
        await pg.wait_for_selector('#aiChk'); await pg.click('#aiChk'); await pg.wait_for_selector('.ai-box.ok',timeout=5000)
        print('ai:',await pg.text_content('.ai-box'),'| verdict:',await pg.text_content('.res'))
        await pg.screenshot(path=HERE+'/shots/aud/n_ai.png')
        # review + weak
        await pg.goto(B+'#review'); await pg.wait_for_selector('#go'); print('review start:',await pg.text_content('#go'))
        await pg.click('#go'); await pg.wait_for_selector('#sessBox .fc'); print('review card tag:',await pg.text_content('.fc .tg'))
        await pg.goto(B+'#weak'); await pg.wait_for_timeout(400); print('weak:',(await pg.inner_text('#app'))[:160].replace('\n',' | '))
        await b.close()
    print('errors',errs)
asyncio.run(main())
