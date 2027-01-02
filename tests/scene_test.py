"""The window on the mountains and the colours of the kinds of work.
The trail is the plan of the day (a stop = a step), the sky follows the clock, the text on it stays readable, and the picture never stands beside a task."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP
import layout_test as L
from playwright.async_api import async_playwright
bad=[]
def ok(n,c,x=''):
    print('ok  ' if c else 'FAIL',n,x if not c else '')
    if not c: bad.append(n)
def lum(c):
    f=lambda v:v/12.92 if v<=.03928 else ((v+.055)/1.055)**2.4
    r,g,b=[f(int(c[i:i+2],16)/255) for i in (1,3,5)]; return .2126*r+.7152*g+.0722*b
def ratio(a,b): a,b=sorted((lum(a),lum(b)),reverse=True); return (a+.05)/(b+.05)
def mix(a,b,k): return '#'+''.join('%02x'%round(int(a[i:i+2],16)*(1-k)+int(b[i:i+2],16)*k) for i in (1,3,5))
STEPS=[{'k':'rev','n':2,'done':1},{'k':'theory','uid':'6','done':0},{'k':'cards','uid':'6','done':0},{'k':'listen','uid':'6','n':8,'done':0}]
SC="()=>{const s=document.querySelector('.sc');return s&&{stops:s.querySelectorAll('.sc-p').length,done:s.querySelectorAll('.sc-p.d').length,cur:s.querySelectorAll('.sc-p.c').length,line:parseFloat(s.querySelector('.sc-r2').style.strokeDasharray)}}"
async def page(b,P,errs,at=None,theme='light',w=390,h=844):
    ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=w<900,has_touch=w<900,reduced_motion='reduce',color_scheme=theme,timezone_id='Asia/Almaty')
    await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(P))+")")
    pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    if at: await pg.clock.set_fixed_time(datetime.datetime.fromisoformat(at+'+05:00'))
    await pg.goto(APP+'#home'); await pg.wait_for_selector('.plan-home'); return ctx,pg
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        # the trail = the plan
        P=L.learner(0); P['m']['plan']={'day':L.T,'len':15,'hold':0,'nonew':0,'steps':[dict(s) for s in STEPS]}
        ctx,pg=await page(b,P,errs); s=await pg.evaluate(SC)
        ok('a stop for every step, one of them is «you are here»',s['stops']==4 and s['done']==1 and s['cur']==1,s); ok('the yellow line stops on the way',0<s['line']<1,s)
        r=await pg.evaluate("[document.querySelectorAll('.ph-st button').length,document.querySelector('.ph-st').lastElementChild.className,document.querySelector('.ph-st .d').textContent]"); ok('what is left stands first, what is done is one line',r[0]==3 and r[1]=='d' and '1 из 4' in r[2],r)
        # the main button of the day is seen at once, also with the address bar of Safari and on a small phone
        for w,h in ((390,844),(390,664),(360,640)):
            c2,p2=await page(b,P,errs,w=w,h=h); r=await p2.evaluate("[Math.round(document.querySelector('.ph-go [data-prun]').getBoundingClientRect().bottom),Math.round(document.querySelector('#nav').getBoundingClientRect().top)]"); ok(f'{w}×{h}: «Начать» without scrolling',r[0]<=r[1],r); await c2.close()
        # the picture never stands beside a task
        seen=[]
        for r,js in (('units',''),('u-1',''),('u-1',"document.querySelector('.stp button[data-t=cards]').click();document.querySelector('#stGo').click()"),('u-1',"document.querySelector('.stp button[data-t=quiz]').click();document.querySelector('#stGo').click()"),('u-1',"document.querySelector('.stp button[data-t=theory]').click();document.querySelector('[data-lm=full]').click();document.querySelector('#lsGo').click()"),('review',''),('speak',''),('prefs','')):
            await pg.evaluate("location.hash='#home'"); await pg.wait_for_timeout(80); await pg.evaluate("h=>{location.hash=h}",'#'+r); await pg.wait_for_timeout(150)
            if js: await pg.evaluate(js); await pg.wait_for_timeout(150)
            if await pg.query_selector('.sc') or await pg.evaluate("document.body.hasAttribute('data-sky')"): seen.append((r,js))
        ok('no picture beside a task or a lesson',not seen,seen)
        # one kind of work = one hue: the title of the page, the row of the plan
        want={'review':'k-rev','test':'k-check','speak':'k-speak','audio':'k-hear','weak':'k-weak','prefs':'k-gear','units':'','verbs':'k-rev','compare':'k-check'}; got={}
        for r in want: await pg.evaluate("h=>{location.hash=h}",'#'+r); await pg.wait_for_timeout(120); got[r]=await pg.evaluate("(document.querySelector('h1.hh .tl')||{className:'none'}).className.replace('tl','').trim()")
        ok('the title of a page has the colour of its kind',got==want,got); await ctx.close()
        # all done: the line comes to the flag; a small plan: the end of a step shows the window, the home page counts it
        for s in P['m']['plan']['steps']: s['done']=1
        ctx,pg=await page(b,P,errs); s=await pg.evaluate(SC); ok('all done: the line comes to the flag',s['line']==1 and s['done']==4 and s['cur']==0,s)
        await pg.evaluate("location.hash='#plan'"); await pg.wait_for_selector('.pl-fin .sc-b'); r=await pg.evaluate("(()=>{const c=document.querySelector('.pl-fin').getBoundingClientRect(),s=document.querySelector('.sc-b').getBoundingClientRect();return [Math.round(s.left-c.left),Math.round(s.right-c.right),document.documentElement.scrollWidth-innerWidth]})()"); ok('the window of the finished plan stays inside its card',r==[0,0,0],r); await ctx.close()
        P=L.learner(0); c=L.U[0]['c']; P['c']={x['id']:[L.T-1,3,250,2,0,L.T-4,3.,5.] for x in c[:2]}; P['m']['plan']={'day':L.T,'len':15,'hold':0,'nonew':0,'steps':[{'k':'rev','n':2,'done':0},{'k':'listen','uid':'1','n':5,'done':0}]}
        ctx,pg=await page(b,P,errs); await pg.click('.ph-go [data-prun]')
        for i in range(40):
            if await pg.query_selector('.done.panel'): break
            await pg.evaluate("(()=>{const v=q=>[...document.querySelectorAll(q)].find(e=>e.getClientRects().length&&!e.disabled),n=v('.flipped [data-primary]')||v('#flip,#sdk');if(n)n.click();})()"); await pg.wait_for_timeout(60)
        s=await pg.evaluate("()=>{const d=document.querySelector('.done.panel .sc-b .sc');return d&&d.querySelectorAll('.sc-p.d').length}"); ok('the end of a step: one stop higher',s==1,s)
        await pg.evaluate("location.hash='#home'"); await pg.wait_for_timeout(200); s=await pg.evaluate(SC); ok('the home page counts it',s['done']==1 and s['cur']==1,s); await ctx.close()
        # the sky by the clock of Almaty, the snow by the season; the dark theme has no bright sky
        for at,theme,sky,snow in (('2026-12-30T08:30:00','light','dawn',1),('2026-12-30T12:30:00','light','day',1),('2026-12-30T16:30:00','light','dusk',1),('2026-12-30T21:00:00','light','night',1),('2027-06-15T05:30:00','light','dawn',0),('2027-06-15T12:30:00','light','day',0),('2027-06-15T20:00:00','light','dusk',0),('2027-06-15T23:30:00','light','night',0),('2026-12-30T12:30:00','dark','night',1),('2026-12-30T16:30:00','dark','dusk',1)):
            ctx,pg=await page(b,P,errs,at,theme); r=await pg.evaluate("[document.body.dataset.sky,+document.body.hasAttribute('data-snow')]"); ok(f'{at} {theme}: {sky}',r==[sky,snow],r)
            v=await pg.evaluate("['--s1','--s2','--hi','--hm'].map(k=>getComputedStyle(document.body).getPropertyValue(k).trim())"); s1,s2,hi,hm=v
            ok('   the text on the sky is readable',min(ratio(hm,s1),ratio(hm,mix(s1,s2,.55)))>=4.5 and ratio(hi,s1)>=4.5 and ratio(hi,s2)>=3,[round(ratio(hm,s1),1),round(ratio(hm,mix(s1,s2,.55)),1),round(ratio(hi,s1),1),round(ratio(hi,s2),1)])
            if at=='2026-12-30T12:30:00' and theme=='light': await pg.click('#hbTheme'); await pg.wait_for_timeout(80); r=await pg.evaluate('document.body.dataset.sky'); ok('the theme button turns the day into the night at once',r=='night',r)
            await ctx.close()
        # a computer: the whole menu is on the screen in every place
        ctx,pg=await page(b,P,errs,w=1280,h=700); long=[]
        for r in ('home','units','speak','stats'):
            await pg.evaluate("h=>{location.hash=h}",'#'+r); await pg.wait_for_timeout(120); d=await pg.evaluate("(()=>{const n=document.querySelector('#nav');return n.scrollHeight-n.clientHeight})()"); long+= [(r,d)] if d>1 else []
        ok('the menu needs no scrolling on a computer',not long,long); await ctx.close(); await b.close()
    print('errors',errs); sys.exit(1 if errs or bad else 0)
asyncio.run(main())
