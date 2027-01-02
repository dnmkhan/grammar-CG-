"""«Скажи правильно»: after a card session with mistakes, up to 3 corrected sentences to say aloud.
Checks: the block appears only after mistakes (a closed row «Скажи их вслух»), asks one sentence at a time, works with dictation (the right sentence counts at once)
and without it («Сказал»), and does not change card scheduling (P.c)."""
import os, sys, json, datetime
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, APP
import asyncio
from playwright.async_api import async_playwright
DICT=r"""(()=>{let fin=null;const dict={onPartial:()=>{},onFinal:f=>{fin=f},onState:()=>{},start:async()=>{setTimeout(()=>fin&&fin({text:window.__say||'hello'}),80)},stop:async()=>{}};
 window.claude={use:async n=>n==='dictation'?dict:null};})();"""
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))
T=(datetime.date.today()-datetime.date(1970,1,1)).days

def pick():
    out=[];types=set()
    for c in U[0]['c']:
        if c['y'] in ('g','e','t','c') and c['y'] not in types and (c.get('full') or c['y'] in ('e','t')):
            out.append(c['id']);types.add(c['y'])
    return out

def seed(ids):
    s={'c':{},'ut':{},'us':{'1':{'on':1}},'vb':{},'vts':0,'m':{'newPerDay':15,'days':{},'ts':1,'mx':[[i,T] for i in ids]}}
    return "if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(s))+");}"

async def run_session(pg,wrong_first):
    seen=set()
    for _ in range(40):
        await pg.wait_for_selector('.fc, .done')
        if not await pg.query_selector('.fc'): return
        c=await pg.evaluate('window.__eguCur()'); key=c['f']
        bad=wrong_first and key not in seen; seen.add(key)
        if await pg.query_selector('.opt'):
            k=c['k']; n=await pg.eval_on_selector_all('.opt','e=>e.length')
            await pg.click(f'.opt[data-o="{(k+1)%n if bad else k}"]')
        elif await pg.query_selector('#inp'):
            await pg.fill('#inp','zz qq' if bad else c['a'][0]); await pg.press('#inp','Enter'); await pg.wait_for_timeout(60)
            if not await pg.query_selector('.fc.flipped'): await pg.press('#inp','Enter')   # «Не совсем» hint → submit again
        elif await pg.query_selector('.bt-pool'):
            await pg.click('#flip')
        else: await pg.click('#flip')
        await pg.wait_for_selector('.fc.flipped')
        if bad and await pg.query_selector('.ask [data-g="1"]'): await pg.click('.ask [data-g="1"]')
        else: await pg.click('[data-primary]')
        await pg.wait_for_timeout(60)

async def open_mist(ctx,ids,dictation):
    if dictation: await ctx.add_init_script(DICT)
    await ctx.add_init_script(seed(ids))
    pg=await ctx.new_page()
    await pg.goto(APP+'#review'); await pg.wait_for_selector('#mist')
    if dictation: await pg.wait_for_function("document.body.classList.contains('hasdict')")
    await pg.click('#mist'); return pg

async def main():
    errs=[]; ids=pick(); print('cards:',ids)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        mk=lambda: b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        # 1) mistakes + dictation
        ctx=await mk(); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await open_mist(ctx,ids,True); pg.on('pageerror',lambda e:errs.append(str(e)))
        await run_session(pg,True)
        await pg.wait_for_selector('#sayR'); await pg.click('#sayR summary')
        if await pg.eval_on_selector_all('.sayr-i.cur','e=>e.map(x=>x.dataset.sri)')!=['0']: errs.append('one sentence at a time: the first one')
        n=await pg.eval_on_selector_all('.sayr-i','e=>e.length'); hl=await pg.eval_on_selector_all('.sayr-i .full b.hl','e=>e.length')
        print('items:',n,'highlighted:',hl)
        if n!=3: errs.append(f'expected 3 sentences, got {n}')
        if hl<2: errs.append('target structure is not highlighted')
        await pg.wait_for_timeout(600)   # progress is saved 250 ms after the last grade
        before=await pg.evaluate("localStorage.getItem('egu5.progress.v1')")
        before=json.loads(before)['c']
        say0=await pg.get_attribute('.sayr-i[data-sri="0"] [data-say]','data-say')
        await pg.evaluate(f"window.__say={json.dumps(say0.lower().rstrip('.!?'))}")
        await pg.click('[data-srmic="0"]'); await pg.wait_for_timeout(300)
        await pg.wait_for_selector('.sayr-i[data-sri="0"] .res.ok'); print('heard and right: counted without a second tap')
        if await pg.eval_on_selector_all('.sayr-i.cur','e=>e.map(x=>x.dataset.sri)')!=['1']: errs.append('the next sentence does not come forward')
        await pg.evaluate("window.__say='banana yellow tomorrow'")
        await pg.click('[data-srmic="1"]'); await pg.wait_for_timeout(300); await pg.press('#srIn1','Enter')
        await pg.wait_for_selector('.sayr-i[data-sri="1"] .diff'); print('wrong:',(await pg.inner_text('.sayr-i[data-sri="1"] .res')).strip())
        if await pg.query_selector('.sayr-i[data-sri="1"] .res.ok'): errs.append('wrong sentence accepted')
        await pg.click('[data-srself="1"]'); await pg.wait_for_selector('.sayr-i[data-sri="1"] .res.shown')
        await pg.click('[data-srself="2"]'); await pg.wait_for_selector('.sayr-i[data-sri="2"] .res.shown')
        cnt=(await pg.inner_text('.sayr-n')).strip(); print('count:',cnt)
        if 'Сказано: 3 из 3' not in cnt: errs.append('counter: '+cnt)
        await pg.screenshot(path=HERE+'/shots/sayr_mic.png',full_page=True)
        await pg.wait_for_timeout(400)
        after=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')"))['c']
        if after!=before: errs.append('«Скажи правильно» changed card scheduling')
        await ctx.close()
        # 2) mistakes, no dictation → only «Сказал»
        ctx=await mk(); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await open_mist(ctx,ids[:2],False); pg.on('pageerror',lambda e:errs.append(str(e)))
        await run_session(pg,True); await pg.wait_for_selector('#sayR'); await pg.click('#sayR summary')
        mics=await pg.eval_on_selector_all('#sayR textarea, #sayR [data-srchk]','e=>e.length'); n=await pg.eval_on_selector_all('.sayr-i','e=>e.length')
        print('no-mic items:',n,'inputs:',mics)
        if mics: errs.append('inputs shown without dictation')
        for i in range(n): await pg.click(f'[data-srself="{i}"]')
        cnt=(await pg.inner_text('.sayr-n')).strip(); print('count:',cnt)
        if f'{n} из {n}' not in cnt: errs.append('self-marking: '+cnt)
        await pg.emulate_media(color_scheme='dark'); await pg.screenshot(path=HERE+'/shots/sayr_nomic_dark.png',full_page=True)
        await ctx.close()
        # 3) no mistakes → no block
        ctx=await mk(); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await open_mist(ctx,ids[:2],True); pg.on('pageerror',lambda e:errs.append(str(e)))
        await run_session(pg,False); await pg.wait_for_selector('.done')
        has=await pg.query_selector('#sayR'); print('clean session block:',bool(has))
        if has: errs.append('block shown after a session without mistakes')
        await ctx.close(); await b.close()
    print('errors:',errs)
    if errs: sys.exit(1)

asyncio.run(main())
