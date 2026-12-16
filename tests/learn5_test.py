import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
import asyncio
from playwright.async_api import async_playwright
B='http://127.0.0.1:8766/index.html'
INIT=r"""(()=>{const fake=async()=>({text:'ok'});fake.json=async function(p){await new Promise(r=>setTimeout(r,200));
 if(String(p).includes('explains in Russian'))return {score:70,good:'Ты верно назвал процесс.',missing:'Не сказал про результат и количество.',wrong:'',model:'Continuous — процесс (I\'ve been reading), Simple — результат (I\'ve read 3 books).'};return {};};
 window.claude={use:async n=>n==='sample'?fake:null};})();"""
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); await ctx.add_init_script(INIT); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        cnt={'mean':0,'work':0}
        for uid in ['1','6','10','13','23','31','56','70','73','100','120']:
            await pg.goto(B+'#u-'+uid); await pg.wait_for_selector('.lsn')
            m=await pg.query_selector('#ls-mean'); w=await pg.query_selector('#ls-work')
            toc=await pg.eval_on_selector_all('.ls-toc a','e=>e.map(x=>x.textContent)')
            nums=await pg.eval_on_selector_all('.ls-sec .ls-k i','e=>e.map(x=>x.textContent)')
            cnt['mean']+=bool(m);cnt['work']+=bool(w)
            print(uid,'mean',bool(m),'work',bool(w),'toc',len(toc),'nums',nums[-1] if nums else None, 'match', len(toc)==len(nums))
        await pg.goto(B+'#u-10'); await pg.wait_for_selector('#ls-mean')
        await pg.evaluate("document.getElementById('ls-mean').scrollIntoView()")
        for i in range(6):
            if await pg.query_selector(f'.mi[data-mi="{i}"] [data-mk]'): await pg.click(f'.mi[data-mi="{i}"] [data-mk="0"]')
        print('mean score:',await pg.inner_text('#miSc'))
        await pg.screenshot(path=HERE+'/shots/j/v5_mean.png')
        await pg.evaluate("document.getElementById('ls-work').scrollIntoView()")
        for el in await pg.query_selector_all('.we[data-we]'):
            if await el.query_selector('[data-wo]'): await (await el.query_selector('[data-wo]')).click()
            else: await (await el.query_selector('input')).fill('have been'); await (await el.query_selector('[data-wg]')).click()
        await pg.screenshot(path=HERE+'/shots/j/v5_work.png')
        print('worked fb:',await pg.eval_on_selector_all('.we-fb','e=>e.map(x=>x.innerText.slice(0,60))'))
        await pg.evaluate("document.getElementById('ls-self').scrollIntoView()")
        await pg.fill('#seIn','Continuous используют, когда важен процесс, сколько времени я что-то делал.'); await pg.click('#seGo'); await pg.wait_for_selector('.ai-box.se')
        print('self-ex:',(await pg.inner_text('.ai-box.se'))[:120].replace('\n',' '))
        await pg.screenshot(path=HERE+'/shots/j/v5_self.png')
        await b.close()
    print('errors',errs)
asyncio.run(main())
