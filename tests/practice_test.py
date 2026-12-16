import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
import asyncio, json
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:8766/index.html'
INIT=r"""
(()=>{let n=0;
const fake=async function(input,opts){return {text:'ok',truncated:false};};
fake.json=async function(input,opts){n++;window.__prompts=(window.__prompts||[]);window.__prompts.push(String(input).slice(0,200));
  await new Promise(r=>setTimeout(r,400));
  if(String(input).includes('Write ONE short')) return {task:'Расскажи, как долго ты учишься в университете и с какого года живёшь в Алматы.',goal:'for / since + Present perfect',starters:["I've been studying","I have lived in Almaty since"],words:['medical university — медицинский университет','since childhood — с детства']};
  return {score:72,target_ok:'partly',target_note:'Present perfect с for/since использован, но в одном месте нужен since вместо for.',corrected:"I have studied at the medical university for three years. I have lived in Almaty since 2019. I like the city.",natural:"I've been studying at medical university for three years, and I've lived in Almaty since 2019.",
   errors:[{wrong:'for 2019',right:'since 2019',why:'После since — точка начала (год), после for — период.',unit:'12',target:true,sentence:'I have lived in Almaty for 2019.',fixed:'I have lived in Almaty since 2019.'},
           {wrong:'the city Almaty',right:'the city',why:'Лишнее уточнение.',unit:'unit 76',target:false,sentence:'I like the city Almaty.',fixed:'I like the city.'},
           {wrong:'at the medical university',right:'at medical university',why:'Артикль не нужен, когда говорим об учёбе вообще.',unit:'74',target:false,sentence:'I study at the medical university.',fixed:'I study at medical university.'}],
   good:'Хорошая структура и понятные предложения.',tip:'Проверяй: период → for, начало → since.'};};
window.claude={use:async(name)=>name==='sample'?fake:null};})();
"""
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(INIT)
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(BASE+'#u-12'); await pg.wait_for_selector('.tabs')
        await pg.click('.tabs button[data-t="speak"]'); await pg.wait_for_selector('#prTask:not([disabled])',timeout=5000)
        await pg.screenshot(path=HERE+'/shots/40_speak_empty.png',full_page=True)
        await pg.click('#prTask'); await pg.wait_for_selector('.pr-q',timeout=5000)
        await pg.click('[data-st="0"]')
        await pg.fill('#prIn',"I have studied at the medical university for three years. I have lived in Almaty for 2019. I like the city Almaty.")
        await pg.screenshot(path=HERE+'/shots/41_speak_task.png',full_page=True)
        await pg.click('#prChk'); await pg.wait_for_selector('.pr-r',timeout=8000)
        await pg.screenshot(path=HERE+'/shots/42_speak_result.png',full_page=True)
        n_err=await pg.eval_on_selector_all('.pr-e','e=>e.length'); print('errors shown',n_err)
        await pg.click('#prCards'); await pg.wait_for_timeout(300)
        print('toast:',await pg.text_content('#toast'))
        st=await pg.evaluate("()=>{const p=JSON.parse(localStorage.getItem('egu5.progress.v1')||'{}');return {u12:p.us&&p.us['12'],u74:p.us&&p.us['74'],wj:(p.m&&p.m.wj||[]).length};}")
        await pg.wait_for_timeout(400)
        st=await pg.evaluate("()=>{const p=JSON.parse(localStorage.getItem('egu5.progress.v1')||'{}');return {u12:p.us&&p.us['12'],u74e:p.us&&p.us['74']&&p.us['74'].e,u74my:p.us&&p.us['74']&&p.us['74'].my,wj:(p.m&&p.m.wj||[]).length};}")
        print(json.dumps(st,ensure_ascii=False)[:900])
        # do some cards in unit 13 with mixed ratings
        await pg.goto(BASE+'#u-13'); await pg.wait_for_selector('.tabs'); await pg.click('.tabs button[data-t="cards"]')
        for i in range(8):
            if await pg.query_selector('.opt:not([disabled])'): await pg.click('.opt >> nth=0')
            elif await pg.query_selector('#inp'): await pg.fill('#inp','xyz'); await pg.click('#chk')
            elif await pg.query_selector('#flip'): await pg.click('#flip')
            await pg.wait_for_selector('[data-primary]'); await pg.click('[data-primary]')
        # quiz in unit 2
        await pg.goto(BASE+'#u-2'); await pg.wait_for_selector('.tabs'); await pg.click('.tabs button[data-t="quiz"]')
        for i in range(5):
            if await pg.query_selector('.opt:not([disabled])'): await pg.click('.opt >> nth=0')
            elif await pg.query_selector('#qin'): await pg.fill('#qin','xyz'); await pg.click('#qchk')
            elif await pg.query_selector('.bt-pool'): await pg.click('#qskip')
            if await pg.query_selector('#selfNo'): await pg.click('#selfNo')
            await pg.wait_for_selector('#qnext'); await pg.click('#qnext')
        await pg.goto(BASE+'#weak'); await pg.wait_for_selector('h1')
        await pg.screenshot(path=HERE+'/shots/43_weak.png',full_page=True)
        txt=await pg.inner_text('#app'); print('weak view:',txt[:700].replace('\n',' | '))
        await pg.click('#wTrain'); await pg.wait_for_selector('.fc'); print('weak training card shown')
        await pg.click('#nav a[data-r="weak"]'); await pg.wait_for_selector('#wQuiz'); await pg.click('#wQuiz'); await pg.wait_for_selector('#quizBox .prog'); print('weak quiz shown')
        await pg.click('#nav a[data-r="weak"]'); await pg.wait_for_selector('[data-wp]'); await pg.click('[data-wp]'); await pg.wait_for_timeout(500)
        print('after Скажи своё button: hash',await pg.evaluate('location.hash'),'tab on:',await pg.eval_on_selector('.tabs button.on','b=>b.dataset.t'))
        # review should include my cards
        await pg.goto(BASE+'#review'); await pg.wait_for_timeout(300); print('review:',(await pg.inner_text('#app'))[:200].replace('\n',' | '))
        await pg.goto(BASE+'#prefs'); await pg.wait_for_selector('#about'); await pg.fill('#about','Студент-медик, люблю футбол'); await pg.wait_for_timeout(1500)
        print('about saved:',await pg.evaluate("()=>JSON.parse(localStorage.getItem('egu5.progress.v1')).m.about"))
        # desktop screenshots
        await pg.set_viewport_size({'width':1280,'height':900}); await pg.goto(BASE+'#weak'); await pg.wait_for_selector('h1'); await pg.screenshot(path=HERE+'/shots/44_weak_desktop.png',full_page=True)
        # no-claude case
        ctx2=await b.new_context(viewport={'width':390,'height':844}); pg2=await ctx2.new_page(); pg2.on('pageerror',lambda e:errs.append('2:'+str(e)))
        await pg2.goto(BASE+'#u-12'); await pg2.wait_for_selector('.tabs'); await pg2.click('.tabs button[data-t="speak"]'); await pg2.wait_for_timeout(1500)
        print('no-claude:',(await pg2.inner_text('#tab'))[:260].replace('\n',' | '))
        await pg2.goto(BASE+'#weak'); await pg2.wait_for_timeout(300); print('empty weak:',(await pg2.inner_text('#app'))[:160].replace('\n',' | '))
        print('prompts sample:',(await pg.evaluate('window.__prompts||[]'))[:1])
        await b.close()
    print('errors:',errs)
asyncio.run(main())
