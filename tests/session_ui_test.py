"""The practice screen on a phone: the progress bar keeps its width next to «undo» and the combo, a toast never covers the exit,
the unit is named once, a quite different answer is not struck out word by word, other correct answers really differ.
After «Найди ошибку» the largest text is the right sentence; a double tap on «Дальше» does not skip the next card; with the keyboard open
the button of the verb drill stands under its fields; the message about the daily goal waits for the end of the task."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))
many=[c for u in U for c in u['c'] if c['y']=='t' and len(c['a'])>8][:1]; gaps=[c for u in U[:20] for c in u['c'] if c['y']=='g' and len(c['a'][0])>3][:6]
S={'c':{c['id']:[T,3,250,2,0,T-3,3.0,5.0] for c in many+gaps},'ut':{},'us':{},'vb':{},'vts':0,'m':{'newPerDay':0,'days':{},'ts':1,'tw':False}}
fails=[]
def ok(n,c,info=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else info)
    if not c: fails.append(n)
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']); ctx=await b.new_context(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,reduced_motion='reduce')
        await ctx.add_init_script("localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(S))+")"); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#review'); await pg.click('#go'); await pg.wait_for_selector('.fc'); wide=seen=False
        for i in range(16):       # the cards are shuffled; the long answer is wrong once, then everything is right
            c=await pg.evaluate('window.__eguCur()')
            if c is None: break
            await pg.wait_for_timeout(90)
            if c['y']=='t' and not seen:
                seen=True
                await pg.fill('#inp','Zebras never sleep'); await pg.click('#chk'); await pg.wait_for_timeout(80)
                if not await pg.query_selector('.fc.flipped'): await pg.click('#chk')
                await pg.wait_for_selector('.fc.flipped'); ok('a different answer is shown as it is',await pg.locator('.diff .d-own').count()==1 and await pg.locator('.diff del').count()==0,await pg.inner_text('.fc'))
                ok('at most two other ways, after the model',await pg.evaluate("()=>{const a=document.querySelector('.sheet .alt'),f=document.querySelector('.sheet .full');return a.querySelectorAll('.sep').length<=1&&!!(f.compareDocumentPosition(a)&4)}"))
                ok('the rule names its topic, the unit is there once',await pg.locator('.rl-b .rl-t').count()==1 and await pg.locator('.fc .ty-r a').count()==0)
            else:
                await pg.fill('#inp',c['a'][0]); await pg.click('#chk'); await pg.wait_for_selector('.fc.flipped')
            await pg.click('[data-primary]'); await pg.wait_for_timeout(80)
            if await pg.query_selector('.undo') and await pg.query_selector('.combo'):
                wide=True; w=await pg.evaluate("document.querySelector('.prog .bar').getBoundingClientRect().width"); ok('the bar is visible next to undo and combo',w>=50,w)
                u=await pg.locator('.undo').bounding_box(); ok('undo is easy to hit',u['width']>=44 and u['height']>=44,u)
                ok('the header fits',await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
                await pg.evaluate("()=>{const t=document.querySelector('#toast');t.textContent='Дневная цель выполнена: 40 ответов!';t.hidden=false}")
                x=await pg.locator('.fx-x').bounding_box(); t=await pg.locator('#toast').bounding_box(); ok('a toast does not cover the exit',t['y']>=x['y']+x['height']-4,[x,t]); break
        ok('undo and combo were met together',wide); await ctx.close()
        async def phone(ids,m=None,at='#review'):
            P={'c':{i:[T,3,250,2,0,T-3,3.0,5.0] for i in ids},'ut':{},'us':{},'vb':{},'vts':0,'m':{'newPerDay':0,'days':{},'ts':1,'tw':False,**(m or {})}}
            ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
            await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(P))+")"); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(APP+at); await pg.click('#go' if at=='#review' else '#vtGo'); await pg.wait_for_selector('.fc'); return ctx,pg
        # «Найди ошибку»: the sentence is mended in its place
        e=next(c for u in U[:20] for c in u['c'] if c['y']=='e' and len(c['a'][0])>25); right=e['a'][0].replace('**','')
        ctx,pg=await phone([e['id']]); ok('no verdict colour before the answer',await pg.evaluate("getComputedStyle(document.querySelector('.fc .fr')).textDecorationLine")=='none')
        await pg.click('#flip'); await pg.wait_for_selector('.fc.flipped')
        r=await pg.evaluate("()=>{const f=document.querySelector('.fc .fr').cloneNode(true),n=f.querySelectorAll('ins').length;f.querySelectorAll('del,button').forEach(x=>x.remove());return [f.textContent.replace(/\\s+/g,' ').trim(),n,[...document.querySelectorAll('.sheet .full')].filter(x=>x.getClientRects().length).length]}")
        ok('the largest text is the right sentence, once, with the changed words marked',r[0]==right and r[1]>0 and r[2]==0,[r,right]); await ctx.close()
        # a double tap on «Дальше»
        ch=[c['id'] for u in U[:20] for c in u['c'] if c['y']=='c'][:3]; ctx,pg=await phone(ch); c0=(await pg.evaluate('window.__eguCur()'))['id']; o=await pg.locator('.opt >> nth=0').bounding_box(); await pg.touchscreen.tap(o['x']+40,o['y']+20); await pg.wait_for_selector('.fc.flipped'); await pg.wait_for_timeout(500)
        q=(await pg.evaluate('window.__eguQueue()'))['ids']; ch2=q[q.index(c0)+1]   # the very next card, whatever the first answer was
        n=await pg.locator('.sheet [data-primary]').bounding_box(); x,y=n['x']+n['width']/2,n['y']+n['height']/2; await pg.touchscreen.tap(x,y); await pg.touchscreen.tap(x,y); await pg.wait_for_timeout(200)
        ok('a double tap on «Дальше» does not press «Не знаю» of the next card',not await pg.query_selector('.fc.flipped') and (await pg.evaluate('window.__eguCur()'))['id']==ch2,await pg.inner_text('.prog'))
        await pg.wait_for_timeout(400); await pg.touchscreen.tap(x,y); await pg.wait_for_timeout(150); ok('later the same tap works',bool(await pg.query_selector('.fc.flipped'))); await ctx.close()
        # verbs: the keyboard is open, the button stands right under the fields
        ctx,pg=await phone([],at='#verbs'); await pg.focus('#v2'); await pg.wait_for_timeout(100); d=await pg.evaluate("document.querySelector('#vchk').getBoundingClientRect().top-document.querySelector('.vin').getBoundingClientRect().bottom"); ok('verbs: the button is not under the keyboard',0<=d<70,d)
        ok('verbs: the same frame as the cards',await pg.evaluate("document.body.classList.contains('focus')&&!!document.querySelector('.prog .fx-x')")); await pg.click('.fx-x'); await pg.wait_for_selector('#vtGo'); await ctx.close()
        # the daily goal is reached in the middle of a session
        ctx,pg=await phone(ch,{'goal':20,'days':{datetime.date.today().isoformat():{'n':0,'nw':0,'q':0,'a':19,'w':0}}}); await pg.click('.opt >> nth=0'); await pg.wait_for_selector('.fc.flipped'); await pg.click('.sheet [data-primary]'); await pg.wait_for_timeout(450)
        ok('the message about the goal does not cover the next sentence',await pg.is_hidden('#toast'),await pg.inner_text('#toast')); await pg.click('.fx-x'); await pg.wait_for_timeout(600)
        ok('it comes when the task is over',await pg.is_visible('#toast') and 'Дневная цель' in await pg.inner_text('#toast'),await pg.inner_text('#toast')); await ctx.close(); await b.close()
    print('errors',fails+errs); return fails+errs
sys.exit(1 if asyncio.run(main()) else 0)
