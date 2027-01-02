"""The practice of a lesson: «Что это значит?», a worked example, a task with a hint, a task on your own; the end asks to explain the rule in your own words."""
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, ls_answer
import asyncio
from playwright.async_api import async_playwright
B='http://127.0.0.1:8766/index.html'
INIT=r"""(()=>{const fake=async()=>({text:'ok'});fake.json=async function(p){await new Promise(r=>setTimeout(r,200));
 if(String(p).includes('explains in Russian'))return {score:70,good:'Ты верно назвал процесс.',missing:'Не сказал про результат и количество.',wrong:'',model:'Continuous — процесс (I\'ve been reading), Simple — результат (I\'ve read 3 books).'};return {};};
 window.claude={use:async n=>n==='sample'?fake:null};})();"""
async def main():
    errs=[]; bad=[]
    def ok(n,c,x=''):
        print('ok  ' if c else 'FAIL',n,x if not c else '')
        if not c: bad.append(n)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); await ctx.add_init_script(INIT); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(B+'#u-10'); await pg.wait_for_selector('#lsGo'); mean=work=0
        for uid in ['1','6','10','13','23','31','56','70','73','100','120']:
            k=[x['key'] for x in await pg.evaluate('id=>window.__eguLesson(id)',uid)]; mean+='mean0' in k; work+='work' in k and 'hint' in k and 'solo' in k
        ok('meaning questions and worked examples stand in most lessons',mean>=5 and work>=9,(mean,work))
        # one lesson to the end: the worked example shows the task, the thought and the answer; after an answer the reason is seen
        await pg.click('#lsGo'); seen=set(); why=0
        for i in range(60):
            L=await pg.evaluate('window.__eguLs()'); seen.add(L['key'].rstrip('0123456789.'))
            if L['k']=='work':
                t=await pg.inner_text('.wk'); ok('the worked example: the task, the thought, the answer',all(w in t for w in ('Задание','Думаем','Ответ')),t[:200]); await pg.screenshot(path=HERE+'/shots/j/v5_work.png')
            if L['key']=='sum': break
            if L['k']=='q':
                await ls_answer(pg,i%2==0); why+=await pg.query_selector('.sheet .res') is not None
                if L['key']=='mean0': await pg.screenshot(path=HERE+'/shots/j/v5_mean.png')
            await pg.click('#lsNx')
        ok('every kind of task was on the way',{'mean','work','hint','solo'}<=seen and why>8,(seen,why))
        # the rule in your own words
        await pg.click('#ls-self summary'); await pg.fill('#seIn','Continuous используют, когда важен процесс, сколько времени я что-то делал.'); await pg.click('#seGo'); await pg.wait_for_selector('.ai-box.se')
        t=await pg.inner_text('.ai-box.se'); ok('the explanation is checked and the better one is shown','70%' in t and 'Continuous — процесс' in t,t[:200])
        await pg.screenshot(path=HERE+'/shots/j/v5_self.png')
        await b.close()
    print('errors',errs); sys.exit(1 if bad or errs else 0)
asyncio.run(main())
