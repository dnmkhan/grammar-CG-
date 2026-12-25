"""A gap card can be answered aloud with the whole sentence: the words around the gap are taken away, the rest is checked.
1) heardGap() on tricky sentences and on EVERY one-gap card: the spoken full sentence is accepted; 2) the button works in a session and in a test."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))
DICT=r"""(()=>{let fin=null,par=null;const dict={onPartial:f=>{par=f},onFinal:f=>{fin=f},onState:()=>{},start:async()=>{setTimeout(()=>{par({text:window.__say.slice(0,9)});fin({text:window.__say});par({text:''});},60)},stop:async()=>{}};
 window.claude={use:async n=>n==='dictation'?dict:null};})();"""
fails=[]
def ok(n,c,info=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else info)
    if not c: fails.append(n)
C1=next(c for c in U[0]['c'] if c['y']=='g' and c['f'].count('___')==1 and c.get('full'))
S={'c':{C1['id']:[T,3,250,2,0,T-3,3.0,5.0]},'ut':{},'us':{},'vb':{},'vts':0,'m':{'newPerDay':0,'days':{},'ts':1,'tw':False}}
CASES=[("She ___ (work) in a clinic.","she works in a clinic","works"),("She ___ (work) in a clinic.","works","works"),("She ___ (work) in a clinic.","She's working in a clinic.","'s working"),
 ("I'm looking ___ my keys.","I'm looking for my keys","for"),("I'm looking ___ my keys.","I am looking for my keys","for"),("___ you ever been to Turkey?","Have you ever been to Turkey","Have"),
 ("There's a café ___ the corner.","there's a cafe on the corner","on"),("I've ___ (already / see) it.","I've already seen it","already seen"),("I ___ (not / know).","I don't know","don't know"),
 ("He ___ (be) late.","he he was late","he was"),("We met ___ 9.","we met at 9","at"),("We met ___ 9.","we met at nine","at"),("We had ___ lunch.","we had lunch","—"),("We had ___ lunch.","we had a lunch","a"),("They ___ (be) here since May.","they've been here since May","have been")]
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']); ctx=await b.new_context(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
        await ctx.add_init_script(DICT); await ctx.add_init_script("localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(S))+")")
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+'#review'); await pg.wait_for_function('window.__eguHeard&&document.body.classList.contains("hasdict")')
        for f,t,w in CASES:
            r=await pg.evaluate('([f,t])=>window.__eguHeard(f,t)',[f,t]); ok(f'«{t}» → «{w}»',r==w,r)
        cards=[[c['id'],c['f'],c['full']] for u in U for c in u['c'] if c['y']=='g' and c['f'].count('___')==1 and c.get('full')]
        bad=await pg.evaluate("""L=>L.map(([id,f,full])=>{const s=full.replace(/\\*\\*/g,'').replace(/\\([^)]*\\)/g,' ').replace(/[.,!?;:"“”]+(?=\\s|$)/g,'');const h=window.__eguHeard(f,s),r=window.__eguJudge(id,h);return r&&r.ok?null:[id,f,h];}).filter(Boolean)""",cards)
        ok(f'the whole sentence is accepted on all {len(cards)} cards',not bad,bad[:12])
        await pg.evaluate('t=>{window.__say=t}',C1['full'].replace('**','')); await pg.click('#go'); await pg.wait_for_selector('#mic'); m=await pg.locator('#mic').bounding_box(); ok('the button is big enough and on the screen',m['width']>=44 and m['height']>=44 and m['x']+m['width']<=360,m)
        await pg.click('#mic'); await pg.wait_for_timeout(250); v=await pg.input_value('#inp'); ok('only the missing words are left in the gap',len(v)<len(C1['full'])/1.5 and v,v)
        ok('the gap in the sentence shows them',v in await pg.inner_text('.fr')); await pg.click('#chk'); await pg.wait_for_selector('.fc.flipped .res.ok'); ok('and the answer is right',True)
        await pg.screenshot(path=os.path.join(HERE,'shots','speak_gap.png')); await b.close()
    print('errors',fails+errs); return fails+errs
sys.exit(1 if asyncio.run(main()) else 0)
