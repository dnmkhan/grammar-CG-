"""Layout: no word breaks inside a label, no text leaves its box, nothing lies on something else.
The learner found «прочитан/о» and a button text outside its pill on his iPhone (402 px): every test before looked only for a page wider than the screen.
Here: a learner with every status a topic can have, all pages, topics, lesson steps, cards and tests; `LOOK` measures each line of text on the screen."""
import os, sys, json, time, random, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from common import CHROME, APP, SITE, ls_answer
from playwright.async_api import async_playwright
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8')); IDS=[u['id'] for u in U]
T=(datetime.date.today()-datetime.date(1970,1,1)).days
# BROKEN a word on two lines · SPILL text outside its box · CUT text cut by its box · PILLWRAP a one-line label on two lines · OVERLAP text on text · CTRL a control on a control · OFF / WIDE outside the screen · SVGOUT words outside a diagram
LOOK=r"""()=>{const out=[];const add=(t,e,x)=>{const c=e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className;let par=e.parentElement;out.push([t,e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+'.'+String(c||'').split(' ').slice(0,3).join('.')+' < '+(par?par.tagName.toLowerCase()+'.'+String(par.className&&par.className.baseVal!==undefined?par.className.baseVal:par.className||'').split(' ').slice(0,2).join('.'):''),x]);};
const W=innerWidth,T=[];const vis=p=>{if(!p.getClientRects().length||(p.checkVisibility&&!p.checkVisibility({contentVisibilityAuto:true})))return false;{const d=p.closest('details:not([open])');if(d&&!p.closest('summary'))return false;if(d&&p.closest('summary').parentElement!==d)return false;}for(let x=p;x;x=x.parentElement){const s=getComputedStyle(x);if(s.visibility==='hidden'||+s.opacity<.05||s.display==='none')return false;}return true;};
const layer=p=>{for(let x=p;x&&x!==document.body;x=x.parentElement){const s=getComputedStyle(x);if(s.position==='fixed'||s.position==='sticky')return x;}return null;};
const clip=p=>{let r=[-1e9,-1e9,1e9,1e9],any=0;for(let x=p;x&&x!==document.body;x=x.parentElement){const s=getComputedStyle(x);if(s.overflowX!=='visible'||s.overflowY!=='visible'){const q=x.getBoundingClientRect();r=[Math.max(r[0],q.left),Math.max(r[1],q.top),Math.min(r[2],q.right),Math.min(r[3],q.bottom)];any=x;}}return[r,any];};
const tw=document.createTreeWalker(document.body,4);while(tw.nextNode()){const n=tw.currentNode,p=n.parentElement;if(!n.textContent.trim()||!p||['SCRIPT','STYLE','OPTION','TITLE'].includes(p.tagName)||p.closest('.sr-only,.vh,[aria-live].vh')||!vis(p))continue;
 const svg=p.closest('svg');const rg=document.createRange();const tx=n.textContent;
 if(!svg){const re=/(?<!\p{L})(?:V|be)?-(?:ing|ed|er|est|self)(?![\p{L}-])|[\p{L}\p{N}]+/gu;let m;while((m=re.exec(tx))){if(m[0].length<2)continue;rg.setStart(n,m.index);rg.setEnd(n,m.index+m[0].length);const R=[...rg.getClientRects()].filter(r=>r.width>.5);if(R.length>1&&Math.abs(R[0].top-R[R.length-1].top)>4)add('BROKEN',p,m[0]);}}
 rg.selectNodeContents(n);const [c,ce]=clip(p);const R=[...rg.getClientRects()].filter(r=>r.width>2&&r.height>4);const ly=layer(p);
 for(const r0 of R){const l=Math.max(r0.left,c[0]),t=Math.max(r0.top,c[1]),rr=Math.min(r0.right,c[2]),b=Math.min(r0.bottom,c[3]);if(rr-l<2||b-t<4)continue;const sh=(r0.height)*.22;T.push({l,r:rr,t:t+sh,b:b-sh,p,ly,tx:tx.trim().slice(0,30),n});}
 if(!svg){const lines=new Set(R.map(r=>Math.round(r.top/5))).size;
  for(let x=p,k=0;x&&x!==document.body&&k<6;x=x.parentElement,k++){const s=getComputedStyle(x);const bx=s.backgroundColor!=='rgba(0, 0, 0, 0)'||parseFloat(s.borderTopWidth)>0||parseFloat(s.borderLeftWidth)>0;if(s.display==='inline'||s.overflowX!=='visible')  {if(s.overflowX!=='visible'&&s.textOverflow!=='ellipsis'&&!/(auto|scroll)/.test(s.overflowX)){const q=x.getBoundingClientRect();if(R.some(r=>r.right>q.right+1||r.left<q.left-1))add('CUT',x,tx.trim().slice(0,40));}if(s.overflowX!=='visible')break;continue;}
   if(bx){const q=x.getBoundingClientRect();const R2=R.filter(r=>r.right>q.right-1.5&&parseFloat(s.paddingRight)>2||r.right>q.right+1||r.left<q.left-1||r.bottom>q.bottom+5||r.top<q.top-5);if(R2.length)add('SPILL',x,tx.trim().slice(0,40)+' +'+Math.round(Math.max(...R2.map(r=>Math.max(r.right-q.right,r.bottom-q.bottom,q.left-r.left)))));break;}}
  const pill=p.closest('button,.btn,.chip,.tag,.ms,.pill,.badge,[role=tab]');if(pill&&lines>1){const s=getComputedStyle(pill);if(parseFloat(s.borderRadius)>=40||s.borderRadius.includes('%')||pill.matches('.tag,.ms,[role=tab],.uh .btn,.ls-bar .chip'))add('PILLWRAP',pill,pill.textContent.trim().slice(0,50));}
  if(R.some(r=>r.right>W+1||r.left<-1)&&!ce)add('OFF',p,tx.trim().slice(0,40));
 }else{const q=svg.getBoundingClientRect();if(R.some(r=>r.right>q.right+2||r.left<q.left-2||r.bottom>q.bottom+3||r.top<q.top-3))add('SVGOUT',svg,tx.trim().slice(0,40));}
}
T.sort((a,b)=>a.t-b.t);for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length&&T[j].t<T[i].b;j++){const a=T[i],b=T[j];if(a.n===b.n||a.ly!==b.ly)continue;const ox=Math.min(a.r,b.r)-Math.max(a.l,b.l),oy=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(ox>2&&oy>2)add('OVERLAP',a.p,a.tx+' × '+b.tx);}
/* controls over controls */
const C=[...document.querySelectorAll('button,a,input,textarea,select')].filter(e=>vis(e)&&!e.closest('svg')).map(e=>({e,r:e.getBoundingClientRect(),ly:layer(e),c:clip(e)[0]})).map(o=>({e:o.e,ly:o.ly,l:Math.max(o.r.left,o.c[0]),t:Math.max(o.r.top,o.c[1]),r:Math.min(o.r.right,o.c[2]),b:Math.min(o.r.bottom,o.c[3])})).filter(o=>o.r-o.l>2&&o.b-o.t>2);
for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j];if(a.ly!==b.ly||a.e.contains(b.e)||b.e.contains(a.e))continue;if(Math.min(a.r,b.r)-Math.max(a.l,b.l)>3&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>3)add('CTRL',a.e,(a.e.textContent.trim().slice(0,20)||a.e.id)+' × '+(b.e.textContent.trim().slice(0,20)||b.e.id));}
for(const o of C){if(o.r>W+1&&!clip(o.e)[1])add('OFF',o.e,o.e.textContent.trim().slice(0,30));}
if(document.documentElement.scrollWidth>W+1)add('WIDE',document.body,document.documentElement.scrollWidth);
return out}"""
def learner(mode):
    random.seed(4); P={'c':{},'us':{},'ut':{},'vb':{v:[3,2,2,T] for v in ('be','begin','take','go')},'vts':0}; good=[[T-16,10,10],[T-4,10,9.5]]; now=int(time.time()*1000)
    S=[{'md':good,'mc':{'c':1,'n':0,'d':T+11,'l':0}},{'md':good,'mc':{'c':1,'n':0,'d':T-1,'l':0}},{'md':good,'mc':{'c':1,'n':2,'d':T-1,'l':1}},{'md':good,'mc':{'c':1,'n':3,'d':T+45,'l':1}},{'md':[[T-3,9,7]]},None]
    for i,u in enumerate(U):
        s=S[(i+mode)%6]; P['ut'][u['id']]=1; P['us'][u['id']]={'on':1,'th':1,**s} if s else {}
        if s:
            for c in u['c']: P['c'][c['id']]=[T+random.randint(-1,40),30,250,4,random.choice([0,0,1,5]),T-3,30.,5.2]
    days={(datetime.date.today()-datetime.timedelta(i)).isoformat():{'n':40,'nw':8,'q':8,'a':50,'w':7} for i in range(24)}
    P['m']={'newPerDay':15,'days':days,'ts':1,'lastUnit':'8','goal':40,'planLen':15,'diag':1,'sk':[T-123,T],'showRu':mode!=1,'lsPos':{i+':k':'core' for i in IDS[::2]},
      'wj':[{'ts':now,'u':IDS[i] if i%3 else '','w':'I have been living in Almaty since five years','r':'I have been living in Almaty for five years','why':'С периодом нужен предлог for.'} for i in range(6)],
      'gl':[{'w':w,'tr':t,'ts':now,'d':T,'b':1} for w,t in (('gastroenterologist','гастроэнтеролог'),('to come down with something','заболеть чем-то'))]}
    return P
PAGES=['home','plan','review','weak','test','units','tenses','compare','verbs','speak','talk','blocks','situation','med','med/anam','audio','hear','stats','glossary','prefs','diag','search']
bad={}; seen=[0]
async def look(pg,w,where):
    await pg.evaluate("document.querySelectorAll('#app details:not([open])').forEach(d=>d.open=true)"); seen[0]+=1
    for kind,el,x in await pg.evaluate(LOOK): bad.setdefault((kind,el),[]).append((w,where,x))
async def go(pg,h,ms=130): await pg.evaluate("h=>{location.hash=h}",'#'+h); await pg.wait_for_timeout(ms)
async def walk(b,w,h,mode,units,errs):
    ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=w<900,has_touch=w<900,reduced_motion='reduce')
    await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(learner(mode)))+")")
    pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); ext=[]; pg.on('request',lambda r:ext.append(r.url) if 'fonts.g' in r.url else None)
    await pg.goto(APP+'#home'); await pg.wait_for_selector('.plan-home'); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(300)
    if not await pg.evaluate("[...document.fonts].filter(f=>f.status==='loaded').length>=3") or ext: bad[('FONTS','own fonts')]=[(w,'home',ext)]
    for r in PAGES: await go(pg,r,200); await look(pg,w,r)
    await go(pg,'glossary',200); await pg.evaluate("Promise.all(['core','base','ru'].map(__eguDx.load))") # the dictionary: page and card
    for q in ('see','gastroenterologist','abandon','it\'s','look forward to','боль','проверить','resuscitation','straightforward'):
        await pg.fill('#dxQ',q); await pg.wait_for_timeout(260); await look(pg,w,'dict '+q)
    for q in ('appointment','feel','otolaryngologist','карточка'): await pg.evaluate("q=>__eguDx.open(q)",q); await pg.wait_for_timeout(120); await look(pg,w,'card '+q); await pg.keyboard.press('Escape')
    for n,u in enumerate(units):
        await go(pg,'u-'+u.lower()); await look(pg,w,'u-'+u)
        if n%3==0: # a read topic opens as the rule, a new one as the start of its lesson: look at the other one too
            sm=await pg.query_selector('#rule'); await pg.click('[data-lm=full]' if sm else '[data-lm=sum]'); await look(pg,w,'u-'+u+(' lesson' if sm else ' rule'))
        if n%8==0: # the lesson by steps, every task before and after the answer
            if await pg.query_selector('#rule'): await pg.click('[data-lm=full]')
            await pg.click('#lsNew' if await pg.query_selector('#lsNew') else '#lsGo')
            for s in range(60):
                L=await pg.evaluate('window.__eguLs()'); await look(pg,w,f"u-{u} {L['key']}")
                if L['key']=='sum': break
                if L['k']=='q': await ls_answer(pg,s%3!=0); await look(pg,w,f"u-{u} {L['key']} answered")
                await pg.evaluate("document.querySelector('#lsNx').click()")
            await go(pg,'home',60)
        if n%8==4: # the sound and the speech: the start, the player with its settings, the task
            for tab,bt in (('listen',['#stGo','#shNext','#shCfg']),('speak',['#prFree'])):
                await go(pg,'u-'+u.lower()); await pg.evaluate("t=>document.querySelector('.stp button[data-t=\"'+t+'\"]').click()",tab); await pg.wait_for_timeout(90); await look(pg,w,f'u-{u} {tab}')
                for q in bt:
                    if await pg.query_selector(q) and await pg.is_visible(q): await pg.evaluate("q=>document.querySelector(q).click()",q); await pg.wait_for_timeout(120); await look(pg,w,f'u-{u} {tab} {q}')
                await pg.keyboard.press('Escape'); await go(pg,'home',60)
        if n%10==3: # cards and a test: before and after the answer
            for tab in ('cards','quiz'):
                await go(pg,'home',60); await go(pg,'u-'+u.lower()); await pg.evaluate("t=>document.querySelector('.stp button[data-t=\"'+t+'\"]').click()",tab); await pg.wait_for_timeout(60); await look(pg,w,f'u-{u} {tab}'); await pg.click('#stGo'); await pg.wait_for_timeout(90)
                for s in range(40):
                    if not await pg.query_selector('.fc'): break
                    await look(pg,w,f'u-{u} {tab} {s}')
                    await pg.evaluate("""s=>{const v=q=>[...document.querySelectorAll(q)].find(e=>e.getClientRects().length&&!e.disabled),n=v('#qnext,.flipped [data-primary]');if(n)return n.click();
                      const o=[...document.querySelectorAll('.opt')].filter(e=>e.getClientRects().length&&!e.disabled);if(o.length)return o[s%o.length].click();
                      const i=v('#inp,#qin');if(i){i.value='this is a wrong answer for the test';i.dispatchEvent(new Event('input',{bubbles:true}));const k=v('#chk,#qchk');if(k)return k.click();}
                      const f=v('#flip,#qskip,#selfNo,[data-primary]');if(f)f.click();}""",s); await pg.wait_for_timeout(40)
            await go(pg,'home',60)
    await ctx.close()
# SMALL: a control on a topic page or in the settings lower or narrower than 44 px on a phone (links inside text are allowed, as in WCAG 2.5.5).
# A checkbox in a switch row (label.tgl) is pressed by the whole row: the row is measured. Other checkboxes and radios are not measured.
TAP=r"""()=>{const a=document.querySelector('#app');return [...a.querySelectorAll('button,a,input,select,textarea,summary')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!(e.tagName==='A'&&e.closest('p,li,.rt,.ls-toc'))&&e.type!=='file'&&!((e.type==='checkbox'||e.type==='radio')&&!e.closest('label.tgl'))).map(e=>[e,(e.type==='checkbox'||e.type==='radio'?e.closest('label.tgl'):e).getBoundingClientRect()]).filter(([e,r])=>r.height<43.5||r.width<43.5).map(([e,r])=>e.tagName.toLowerCase()+'.'+String(e.className).split(' ').slice(0,2).join('.')+' '+Math.round(r.width)+'×'+Math.round(r.height)+' '+(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,24))}"""
async def taps(b,errs):
    for scheme in ('light','dark'):
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce',color_scheme=scheme)
        await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(learner(0)))+")")
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#home'); await pg.wait_for_selector('.plan-home')
        async def tap(where):
            for x in await pg.evaluate(TAP): bad.setdefault(('SMALL',x),[]).append((390,where+' '+scheme,''))
        for u in ('1','27'):
            await go(pg,'home',60); await go(pg,'u-'+u,300); await pg.click('[data-acall]'); await tap(f'u-{u} rule'); await pg.click('[data-lm=full]'); await pg.wait_for_timeout(150); await tap(f'u-{u} lesson')
            await pg.click('#lsNew' if await pg.query_selector('#lsNew') else '#lsGo')
            for s in range(60):
                L=await pg.evaluate('window.__eguLs()'); await tap(f"u-{u} {L['key']}")
                if L['key']=='sum': break
                if L['k']=='q': await ls_answer(pg); await tap(f"u-{u} {L['key']} answered")
                await pg.evaluate("document.querySelector('#lsNx').click()")
            for tab in ('cards','quiz','listen','speak'):
                await go(pg,'home',60); await go(pg,'u-'+u,200); await pg.click(f'.stp button[data-t="{tab}"]'); await pg.wait_for_timeout(120); await tap(f'u-{u} {tab}')
                if tab=='listen': await pg.click('#stGo'); await pg.wait_for_timeout(120); await tap(f'u-{u} player')
        await ctx.close()
        for side,url in (('app',APP),('site',SITE+'index.html')): # the settings: the artifact, and the site with the AI key, Gist and offline blocks
            ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce',color_scheme=scheme,service_workers='block')
            await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(learner(0)))+")")
            pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(url+'#home'); await pg.wait_for_selector('.plan-home'); await go(pg,'prefs',400)
            for x in await pg.evaluate(TAP): bad.setdefault(('SMALL',x),[]).append((390,f'prefs {side} {scheme}',''))
            await pg.evaluate("document.querySelectorAll('#app details').forEach(d=>d.open=true)")
            for x in await pg.evaluate(TAP): bad.setdefault(('SMALL',x),[]).append((390,f'prefs {side} {scheme} open',''))
            n=await pg.evaluate("document.querySelectorAll('#app input[type=checkbox]').length"); rows=await pg.evaluate("document.querySelectorAll('#app label.tgl input[type=checkbox]').length")
            if n!=rows or n<6: bad.setdefault(('SMALL','prefs: a checkbox outside a switch row'),[]).append((390,f'{side} {scheme}',f'{rows}/{n}'))
            was=await pg.evaluate("document.querySelector('#pTw').checked"); await pg.click('label:has(#pTw)',position={'x':300,'y':22}) # far from the box: the row itself
            if await pg.evaluate("document.querySelector('#pTw').checked")==was: bad.setdefault(('SMALL','prefs: a press on the row does not switch'),[]).append((390,f'{side} {scheme}',''))
            await ctx.close()
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        await taps(b,errs)
        await asyncio.gather(walk(b,402,760,0,IDS[::4],errs),walk(b,320,568,1,IDS[1::6],errs),walk(b,375,667,2,IDS[2::9],errs)); await walk(b,820,1100,3,IDS[3::30],errs); await walk(b,1280,800,4,IDS[5::30],errs)
        await b.close()
    for (k,el),v in sorted(bad.items()): print('FAIL',k,el,len(v),v[:2])
    print('screens',seen[0]); print('errors',errs)
    if bad or errs: sys.exit(1)
    print('LAYOUT OK')
if __name__=='__main__': asyncio.run(main())
