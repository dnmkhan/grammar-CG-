"""«Без звука до конца дня» (issue #51): one button next to the length of the plan. No automatic voice, no «repeat after me» step in the plan,
the speaker button still works, only this device and only today, nothing about it in the progress."""
import os, sys, json, asyncio, datetime
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
U=json.load(open(os.path.join(os.path.dirname(HERE),'data','units.json'),encoding='utf-8')); C=next(c for c in U[0]['c'] if c['y']=='t')
S={'c':{C['id']:[T,3,250,2,0,T-3,3.0,5.0]},'ut':{'1':1},'us':{'1':{'on':1}},'vb':{},'vts':0,'m':{'newPerDay':0,'planLen':25,'days':{},'ts':1,'tw':False}}
SPY="(()=>{window.__said=[];const p=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!String(this.src).startsWith('data:'))window.__said.push(1);return p.call(this)};const f=window.fetch;window.fetch=function(u){if(/audio\\/u.*mp3/.test(String(u&&u.url||u)))window.__said.push(u);return f.apply(this,arguments)};window.speechSynthesis&&(speechSynthesis.speak=()=>window.__said.push('tts'))})();"
fails=[]
def ok(n,c,info=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else info)
    if not c: fails.append(n)
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']); ctx=await b.new_context(viewport={'width':320,'height':700},is_mobile=True,has_touch=True)
        await ctx.add_init_script(SPY); await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(S))+")")
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP); await pg.wait_for_selector('.plan-home [data-quiet]')
        q=await pg.locator('.plan-home [data-quiet]').bounding_box(); ok('the button is 44 px and on the screen at 320 px',q['width']>=44 and q['height']>=40 and q['x']+q['width']<=320,q)
        kinds=lambda: pg.evaluate("JSON.parse(localStorage.getItem('egu5.progress.v1')).m.plan.steps.map(s=>s.k)")
        await pg.wait_for_timeout(500); k0=await kinds(); await pg.click('[data-quiet]'); await pg.wait_for_timeout(500); k1=await kinds()
        ok('the plan loses only «repeat after me»','listen' in k0 and 'listen' not in k1,[k0,k1]); ok('the state is visible',await pg.get_attribute('[data-quiet]','aria-pressed')=='true')
        ok('nothing about it in the progress','quiet' not in await pg.evaluate("localStorage.getItem('egu5.progress.v1')"))
        async def one():
            await pg.goto(APP+'#home'); await pg.reload(); await pg.goto(APP+'#review'); await pg.wait_for_selector('#go'); 
            if await pg.locator('#go[disabled]').count(): await pg.evaluate("s=>localStorage.setItem('egu5.progress.v1',s)",json.dumps(S)); await pg.reload(); await pg.wait_for_selector('#go')
            await pg.click('#go'); await pg.wait_for_selector('#inp'); await pg.wait_for_timeout(500); await pg.evaluate('window.__said=[]'); await pg.fill('#inp',C['a'][0].replace('**','')); await pg.click('#chk'); await pg.wait_for_selector('.fc.flipped'); await pg.wait_for_timeout(700)
            return await pg.evaluate('window.__said.length')
        ok('no voice after the answer',await one()==0); await pg.click('.fc .full .spk'); await pg.wait_for_timeout(700); ok('the speaker button still speaks',await pg.evaluate('window.__said.length')>0)
        await pg.evaluate("localStorage.setItem('egu5.quiet',+localStorage.getItem('egu5.quiet')-1)"); ok('the next day the voice is back',await one()>0)
        await b.close()
    print('errors',fails+errs); return fails+errs
sys.exit(1 if asyncio.run(main()) else 0)
