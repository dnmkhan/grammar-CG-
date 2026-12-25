"""«Ситуация дня»: a 4-line dialogue answered with the microphone (dictation mock) and without it (typing / «Сказал про себя»).
Checks: samples are hidden until the learner answers; a sample-like answer is accepted, a different one gets a calm «Сравни с
образцом»/«Почти» (never a red cross); «Повтори вслух» is there; finishing records P.m.sit and does not touch card scheduling;
the plan offers the step only when all units of a dialogue are started, and the plan step counts as done."""
import os, sys, json, datetime
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, APP
import asyncio
from playwright.async_api import async_playwright
DICT=r"""(()=>{let fin=null;const dict={onPartial:()=>{},onFinal:f=>{fin=f},onState:()=>{},start:async()=>{setTimeout(()=>fin&&fin({text:window.__say||'hello'}),80)},stop:async()=>{}};
 window.claude={use:async n=>n==='dictation'?dict:null};})();"""
T=(datetime.date.today()-datetime.date(1970,1,1)).days

def seed(units,m=None):
    s={'c':{},'ut':{},'us':{u:{'on':1} for u in units},'vb':{},'vts':0,'m':dict({'newPerDay':15,'days':{},'ts':1},**(m or {}))}
    return "if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(s))+");}"

async def mk(b,units,dictation,m=None):
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
    if dictation: await ctx.add_init_script(DICT)
    await ctx.add_init_script(seed(units,m))
    return ctx

async def main():
    errs=[]
    def check(name,cond,got=''):
        print(('ok  ' if cond else 'BAD ')+name,got)
        if not cond: errs.append(name)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        # 1) with the microphone
        ctx=await mk(b,['1','2','5'],True); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#situation'); await pg.wait_for_selector('.sit-li')
        n=await pg.eval_on_selector_all('.sit-li','e=>e.length'); check('list shows 22 dialogues',n==22,n)
        await pg.wait_for_function("document.body.classList.contains('hasdict')")
        await pg.evaluate("()=>{location.hash='#situation/seminar';}"); await pg.wait_for_selector('#sitMic')
        check('samples hidden before the answer',not await pg.query_selector('.sit-samp'))
        # turn 1: say a sample (lower case, no punctuation, no contraction) → accepted
        await pg.evaluate("window.__say='i am writing a report about the heart'")
        await pg.click('#sitMic'); await pg.wait_for_timeout(300)
        print('heard:',await pg.input_value('#sitIn'))
        await pg.click('#sitChk'); await pg.wait_for_selector('.sit-t.cur .res.ok')
        hl=await pg.eval_on_selector_all('.sit-samp b.hl, .sit-samp strong, .sit-samp b','e=>e.length'); check('sample shows the highlighted structure',hl>=2,hl)
        check('«Повтори вслух» button',bool(await pg.query_selector('#sitRep')))
        await pg.click('#sitRep'); await pg.click('#sitNext'); await pg.wait_for_selector('.sit-t.cur #sitIn')
        # turn 2: a different (free) answer → calm comparison, no red cross
        await pg.fill('#sitIn','I was at the dentist'); await pg.press('#sitIn','Enter'); await pg.wait_for_selector('.sit-t.cur .sit-samp')
        bad=await pg.query_selector('.sit-t.cur .res.bad'); res=(await pg.inner_text('.sit-t.cur .res')).strip()
        check('different answer → «Сравни с образцом», not «wrong»',not bad and ('Сравни' in res or 'Почти' in res),res)
        await pg.click('#sitNext'); await pg.wait_for_selector('.sit-t.cur #sitSelf')
        # turn 3: quiet mode
        await pg.click('#sitSelf'); await pg.wait_for_selector('.sit-t.cur .sit-samp')
        await pg.click('#sitNext'); await pg.wait_for_selector('.sit-t.cur #sitIn')
        # turn 4: a near miss (one word off) → «Почти»
        await pg.fill('#sitIn','I understand this topic today'); await pg.click('#sitChk'); await pg.wait_for_selector('.sit-t.cur .sit-samp')
        res=(await pg.inner_text('.sit-t.cur .res')).strip(); check('one word off → «Почти»','Почти' in res,res)
        await pg.screenshot(path=HERE+'/shots/situation_mic.png',full_page=True)
        await pg.click('#sitNext'); await pg.wait_for_selector('.sit-fin')
        w=await pg.evaluate('document.documentElement.scrollWidth'); check('no horizontal scroll at 390 px',w<=390,w)
        await pg.wait_for_timeout(500)
        st=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')"))
        check('finished dialogue remembered',(st['m'].get('sit') or {}).get('seminar')==T,st['m'].get('sit'))
        check('card scheduling untouched',st['c']=={},len(st['c']))
        await ctx.close()
        # 2) without the microphone: typing only, dark theme
        ctx=await mk(b,['1','2','5'],False); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.emulate_media(color_scheme='dark')
        await pg.goto(APP+'#situation/pharmacy'); await pg.wait_for_selector('#sitIn')
        check('no microphone without dictation',not await pg.query_selector('#sitMic'))
        answers=["I'm looking for something for a cough.","Yes, it is. It always gets worse at night.","I'll take the syrup, please.","No, thank you. I'll take the first dose tonight."]
        oks=0
        for i,a in enumerate(answers):
            await pg.fill('#sitIn',a); await pg.click('#sitChk'); await pg.wait_for_selector('.sit-t.cur .sit-samp')
            oks+=bool(await pg.query_selector('.sit-t.cur .res.ok')); await pg.click('#sitNext')
            if i<3: await pg.wait_for_selector('.sit-t.cur #sitIn')
        await pg.wait_for_selector('.sit-fin'); check('typed samples accepted',oks==4,oks)
        await pg.screenshot(path=HERE+'/shots/situation_dark.png',full_page=True)
        await ctx.close()
        # 3) the daily plan
        ctx=await mk(b,['1'],False,{'planLen':15}); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#home'); await pg.wait_for_selector('.plan-home')
        plan=lambda m: pg.evaluate('m=>window.__eguPlan(m)', m)
        r=await plan({'std':T-2}); check('units not started → no situation step','sit' not in r['steps'],r)
        await ctx.close()
        ctx=await mk(b,['1','2','5','7'],False,{'planLen':15}); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#home'); await pg.wait_for_selector('.plan-home')
        r=await plan({'std':T-2,'planLen':15}); check('15 min, units started → situation step','sit' in r['steps'],r)
        r=await plan({'std':T-2,'planLen':25}); check('25 min → situation step','sit' in r['steps'],r)
        r=await plan({'std':T-2,'planLen':10}); check('10 min → no situation step','sit' not in r['steps'],r)
        r=await plan({'std':T-1,'planLen':25}); check('25 min, dialogue yesterday → no situation step (every other day)','sit' not in r['steps'],r)
        r=await plan({'std':T,'planLen':15}); check('15 min, dialogue today → no second one','sit' not in r['steps'],r)
        await plan({'std':T-2,'planLen':15,'sit':{'seminar':T-1}})
        await pg.evaluate("()=>{location.hash='#plan';}"); await pg.wait_for_selector('.pl-list')
        idx=await pg.evaluate("[...document.querySelectorAll('.pl-s b')].findIndex(x=>x.textContent==='Ситуация дня')")
        desc=await pg.evaluate(f"document.querySelectorAll('.pl-s')[{idx}].querySelector('.small').textContent")
        check('rotation: not the same dialogue as last time',idx>=0 and 'Перед семинаром' not in desc,desc)
        await pg.click(f'[data-run="{idx}"]'); await pg.wait_for_selector('#planBox #sit')
        # a background sync re-render must not wipe an unfinished answer (focus is elsewhere, so only the SITX guard protects it)
        await pg.fill('#sitIn','I have a half-written answer'); await pg.evaluate("document.activeElement&&document.activeElement.blur()")
        await pg.evaluate("window.__eguSoft()"); await pg.wait_for_timeout(100)
        kept=await pg.input_value('#sitIn'); check('background re-render keeps the typed answer',kept=='I have a half-written answer',kept)
        for i in range(4):
            await pg.click('#sitSelf'); await pg.click('#sitNext')
            if i<3: await pg.wait_for_selector('.sit-t.cur #sitSelf')
        await pg.wait_for_selector('.sit-fin #plNext')
        await pg.evaluate("window.__eguSoft()"); await pg.wait_for_timeout(100)
        check('background re-render keeps the final screen',bool(await pg.query_selector('.sit-fin #plNext')))
        await pg.wait_for_timeout(400)
        m=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')"))['m']
        step=[s for s in m['plan']['steps'] if s['k']=='sit'][0]
        check('plan step done, std = today',step['done']==1 and m.get('std')==T,(step,m.get('std')))
        await ctx.close(); await b.close()
    print('errors:',errs)
    if errs: sys.exit(1)

asyncio.run(main())
