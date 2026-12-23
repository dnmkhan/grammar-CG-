"""«Ситуация дня», шаг 2 (#30): разбор ответа ИИ (ответ ИИ подменён).
Checks: a sample-like answer and «Сказал про себя» never call the AI; a free correct answer → «Верно» from the AI;
a wrong one → one mistake in Russian + the corrected sentence with the structure highlighted; «Не ждать» shows the samples at once
and a late AI reply does not change the screen; AI text is escaped; at the end «Скажи правильно» lists the corrected phrases;
an AI error falls back to step 1; nothing lands in card scheduling; a background re-render does not lose the waiting state."""
import os, sys, json, datetime
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, APP
import asyncio
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
# the fake AI: answers by the learner's line; «slow» waits 1.5 s; window.__aiFail makes every call fail
AI=r"""(()=>{const fake=async()=>({text:'ok'});
 fake.json=async function(p){p=String(p);window.__p=(window.__p||[]).concat([p]);
   if(window.__aiFail)throw {code:'overloaded'};
   const g=(/Learner's answer: (.*)/.exec(p)||[])[1]||'';
   if(/slow/i.test(g)){await new Promise(r=>setTimeout(r,1500));return {ok:false,why:'Поздний ответ',fixed:'LATE **fix**'};}
   await new Promise(r=>setTimeout(r,250));
   if(/no I was at home/i.test(g))return {ok:true,why:'Хорошо: Past Simple на месте.',fixed:''};
   if(/we meets/i.test(g))return {ok:false,why:'После we глагол без -s: <img src=x onerror="window.__xss=1">.',fixed:'We **meet** in the library every Tuesday.'};
   return {ok:true,why:'',fixed:''};};
 window.claude={use:async n=>n==='sample'?fake:null};})();"""

def seed(units):
    s={'c':{},'ut':{},'us':{u:{'on':1} for u in units},'vb':{},'vts':0,'m':{'newPerDay':15,'days':{},'ts':1}}
    return "if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(s))+");}"

async def mk(b):
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
    await ctx.add_init_script(AI); await ctx.add_init_script(seed(['1','2','5']))
    return ctx

async def main():
    errs=[]
    def check(name,cond,got=''):
        print(('ok  ' if cond else 'BAD ')+name,got)
        if not cond: errs.append(name)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await mk(b); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#situation/seminar'); await pg.wait_for_selector('#sitIn')
        calls=lambda: pg.evaluate('(window.__p||[]).length')
        # turn 1: a sample → accepted at once, no AI call
        await pg.fill('#sitIn',"I'm writing a report about the heart"); await pg.click('#sitChk'); await pg.wait_for_selector('.sit-t.cur .res.ok')
        check('sample answer → no AI call',await calls()==0,await calls())
        await pg.click('#sitNext'); await pg.wait_for_selector('.sit-t.cur #sitIn')
        # turn 2: free but correct → waiting indicator, then «Верно» from the AI
        await pg.fill('#sitIn','no I was at home yesterday'); await pg.click('#sitChk')
        await pg.wait_for_selector('.sit-wait'); check('waiting indicator with «Не ждать»',bool(await pg.query_selector('#sitNoWait')))
        await pg.evaluate("window.__eguSoft()")
        check('background re-render keeps the waiting state',bool(await pg.query_selector('.sit-wait')))
        await pg.wait_for_selector('.sit-t.cur .sit-ai.ok')
        check('free correct answer → «Верно»',bool(await pg.query_selector('.sit-t.cur .res.ok')))
        pr=(await pg.evaluate('window.__p'))[-1]
        check('prompt has the Russian goal, samples, units and the punctuation note',
              'остался дома' in pr and "I stayed at home because I was ill" in pr and 'Units of English Grammar in Use: 1' in pr and 'ignore punctuation' in pr)
        await pg.click('#sitNext'); await pg.wait_for_selector('.sit-t.cur #sitIn')
        # turn 3: a mistake → one mistake explained, corrected sentence highlighted, AI text escaped
        await pg.fill('#sitIn','we meets in the library every tuesday'); await pg.press('#sitIn','Enter')
        await pg.wait_for_selector('.sit-t.cur .sit-ai.no')
        box=await pg.inner_text('.sit-t.cur .sit-ai'); print('ai box:',box.replace('\n',' | '))
        check('mistake explained in Russian','без -s' in box,box)
        check('corrected sentence with the structure highlighted',await pg.inner_text('.sit-t.cur .sit-fix b.hl')=='meet')
        check('AI text is escaped',not await pg.evaluate('window.__xss||0') and not await pg.query_selector('.sit-ai img'))
        check('«Повтори вслух» says the corrected sentence',await pg.get_attribute('#sitRep','data-say')=='We meet in the library every Tuesday.')
        await pg.screenshot(path=HERE+'/shots/situation_ai.png',full_page=True)
        await pg.click('#sitNext'); await pg.wait_for_selector('.sit-t.cur #sitIn')
        # turn 4: slow AI → «Не ждать» shows the samples, the late reply is ignored
        await pg.fill('#sitIn','slow answer here'); await pg.click('#sitChk'); await pg.wait_for_selector('#sitNoWait')
        await pg.click('#sitNoWait'); await pg.wait_for_selector('.sit-t.cur .sit-samp')
        check('«Не ждать» → step-1 view',not await pg.query_selector('.sit-t.cur .sit-ai'))
        await pg.wait_for_timeout(1700)
        check('late AI reply does not change the screen','LATE' not in await pg.inner_text('#sit') and not await pg.query_selector('.sit-t.cur .sit-ai'))
        await pg.click('#sitNext'); await pg.wait_for_selector('.sit-fin')
        # «Скажи правильно» with the one corrected phrase
        items=await pg.eval_on_selector_all('#sayR .sayr-i','e=>e.map(x=>x.innerText)')
        check('«Скажи правильно»: one corrected phrase',len(items)==1 and 'We meet in the library' in items[0],items)
        await pg.click('[data-srself="0"]'); await pg.wait_for_selector('#sayR .res.shown')
        check('«Сказал» counted','1 из 1' in await pg.inner_text('#sayR .sayr-n'))
        w=await pg.evaluate('document.documentElement.scrollWidth'); check('no horizontal scroll at 390 px',w<=390,w)
        await pg.wait_for_timeout(500)
        st=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')"))
        check('card scheduling untouched',st['c']=={},len(st['c']))
        # the mistake can go to the learner's own cards, only by his tap
        check('AI replies not stored in progress','без -s' not in json.dumps(st,ensure_ascii=False))
        check('dialogue remembered',(st['m'].get('sit') or {}).get('seminar')==T)
        await pg.click('.sit-mine [data-myb]'); await pg.wait_for_timeout(1700); st=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')")); my=[(u,m) for u,x in st['us'].items() for m in x.get('my',[])]
        check('the mistake became a card for tomorrow',len(my)==1 and my[0][0] in ('1','2','5') and my[0][1]['a']==['We meet in the library every Tuesday.'] and st['c'][my[0][1]['id']][0]==T+1,my)
        await ctx.close()
        # AI error → step 1; «Сказал про себя» → no call
        ctx=await mk(b); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#situation/seminar'); await pg.wait_for_selector('#sitIn')
        await pg.evaluate('window.__aiFail=1')
        await pg.fill('#sitIn','I am doing something else'); await pg.click('#sitChk'); await pg.wait_for_selector('.sit-t.cur .sit-samp')
        res=(await pg.inner_text('.sit-t.cur .res')).strip()
        check('AI error → comparison with the samples',('Сравни' in res or 'Почти' in res) and not await pg.query_selector('.sit-ai'),res)
        await pg.click('#sitNext'); await pg.wait_for_selector('.sit-t.cur #sitSelf')
        n0=await pg.evaluate('(window.__p||[]).length')
        await pg.click('#sitSelf'); await pg.wait_for_selector('.sit-t.cur .sit-samp')
        check('«Сказал про себя» → no AI call',await pg.evaluate('(window.__p||[]).length')==n0)
        await ctx.close(); await b.close()
    print('errors:',errs)
    if errs: sys.exit(1)

asyncio.run(main())
