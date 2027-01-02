"""Progress must never be lost when the trainer is opened in a new or cleaned browser.
A fake account database (window.claude.use('db')) holds five days of history; each case opens the page with a
different local state and checks what stays in the account and on the device."""
import os, re, sys, json, time, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, APP, SITE
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
NOW=int(time.time()*1000); H=3600_000
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))
C1=[c['id'] for c in U[0]['c']]; C2=[c['id'] for c in U[1]['c']]
key=lambda d:(datetime.date(1970,1,1)+datetime.timedelta(days=d)).isoformat()
st=lambda due,last,reps=2,lap=0:[due,3,250,reps,lap,last,3.0,5.0]
def account():
    return {'meta':{'k':'meta','ts':NOW-24*H,'m':{'newPerDay':15,'planLen':25,'theme':'dark','rate':1,'days':{key(T-i):{'n':5,'nw':2,'q':3,'a':30,'w':2} for i in range(1,6)},
              'sk':[T-5,T-1],'pd':[T-2,T-1],'wj':[{'ts':NOW-30*H,'u':'1','w':'he go','r':'he goes','why':'-'}],'mx':[[C1[2],T-1]],'msc':{'anam':{'b':90,'l':90,'d':T-2,'n':1}},'lastUnit':'1','ts':NOW-24*H,
              'gl':[{'w':'ward','tr':'палата','b':1,'due':T+2,'ts':NOW-50*H},{'w':'nurse','tr':'медсестра','b':0,'due':T,'ts':NOW-50*H}]}},
            'u-1':{'k':'u-1','ts':NOW-24*H,'c':{i:st(T+3,T-1) for i in C1[:8]},'s':{'on':1,'e':{'ca':40,'cw':4},'r':'1101111111','sd':[[T-6,8,1],[T-1,12,2]]}}}
MOCK=r"""(()=>{const K='__acc';if(!sessionStorage.getItem(K))sessionStorage.setItem(K,JSON.stringify(%s));const rd=()=>JSON.parse(sessionStorage.getItem(K));
const col={get:async()=>{await new Promise(r=>setTimeout(r,%d));const cf=window.__cacheFirst>0;if(cf)window.__cacheFirst--;const R=cf?{}:rd();return{docs:Object.entries(R).map(([id,v])=>({id,data:()=>v})),metadata:{fromCache:cf}}},
 doc:k=>({set:async v=>{const R=rd();R[k]=JSON.parse(JSON.stringify(v));sessionStorage.setItem(K,JSON.stringify(R));window.__writes=(window.__writes||0)+1;}})};
window.claude={use:async n=>n==='db'?{collection:()=>col}:n==='user'?{id:async()=>'u1'}:null};})();"""
def local(m=None,c=None,us=None,ut=None,sy=0):
    M={'newPerDay':15,'rate':1,'rec':True,'voice':'auto','cvoice':'','showRu':True,'days':{},'ts':0,'lastUnit':None,'theme':''}; M.update(m or {})
    return {'c':c or {},'ut':ut or {},'us':us or {},'vb':{},'vts':0,'m':M,**({'sy':1} if sy else {})}
fails=[]
def ok(name,cond,info=''):
    print(('ok   ' if cond else 'FAIL ')+name,info if not cond else '')
    if not cond: fails.append(name)
async def case(b,loc,acc,errs,delay=300,hash_='#home'):
    ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(MOCK%(json.dumps(acc),delay))
    if loc is not None: await ctx.add_init_script("if(!sessionStorage.getItem('__s')){sessionStorage.setItem('__s','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(loc))+");}")
    pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(APP+hash_); await pg.wait_for_function("document.querySelector('#sync')&&document.querySelector('#sync').dataset.s==='synced'",timeout=15000); await pg.wait_for_timeout(2600)
    return ctx,pg
async def state(pg):
    await pg.wait_for_timeout(400)
    return await pg.evaluate("[JSON.parse(sessionStorage.getItem('__acc')),JSON.parse(localStorage.getItem('egu5.progress.v1'))]")
async def answer_word(pg):
    w={'палата':'ward','медсестра':'nurse'}; t=await pg.inner_text('#app'); a=next(v for k,v in w.items() if k in t)
    await pg.fill('#app input',a); await pg.press('#app input','Enter')
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        # habits of mistakes: the larger count, the later day, cards of both devices
        acc=account(); acc['meta']['m']['dk']={'art':[5,T-1,['a1','a2']]}; ctx,pg=await case(b,local({'dk':{'art':[3,T,['b1']],'prep':[2,T,['p1']]},'ts':NOW-H},{C1[0]:st(T+3,T-1)},{'1':{'on':1}},{'1':NOW-H},1),acc,errs); A,L=await state(pg)
        ok('habits of mistakes are joined',L['m'].get('dk')=={'art':[5,T,['b1','a1','a2']],'prep':[2,T,['p1']]}==A['meta']['m'].get('dk'),(L['m'].get('dk'),A['meta']['m'].get('dk'))); await ctx.close()
        # progress of another device arrives between an answer and «undo»: verbs and habits stay
        acc=account(); acc['verbs']={'k':'verbs','ts':NOW-H,'vb':{'go':[9,1,5,T+9],'see':[7,0,4,T+9]}}; acc['meta']['m']['dk']={'art':[5,T-1,['a1']]}
        gid=[c['id'] for c in U[0]['c'] if c['y'] in 'get'][:3]; ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(MOCK%(json.dumps(acc),6000))
        await ctx.add_init_script("if(!sessionStorage.getItem('__s')){sessionStorage.setItem('__s','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(local({'ts':NOW-H,'newPerDay':0,'tw':False},{i:st(T-1,T-4,1) for i in gid},{'1':{'on':1}},{'1':NOW-H},1)))+");}")
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+'#review'); await pg.wait_for_selector('main .btn')
        if not await pg.query_selector('.fc'): await pg.click('#go')
        await pg.wait_for_selector('.fc'); await pg.click('#sdk,#flip'); await pg.wait_for_selector('.flipped'); await pg.click('.fc [data-primary]'); await pg.wait_for_selector('#sUndo'); early=await pg.evaluate("document.querySelector('#sync').dataset.s")
        await pg.wait_for_function("document.querySelector('#sync').dataset.s==='synced'",timeout=15000); await pg.wait_for_timeout(300)
        await pg.evaluate("document.activeElement&&document.activeElement.blur();document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',bubbles:true}))"); await pg.wait_for_timeout(2600); A,L=await state(pg)
        ok('«undo» does not wipe what has just arrived',early!='synced' and set(L['vb'])=={'go','see'} and set(A['verbs']['vb'])=={'go','see'} and 'art' in L['m'].get('dk',{}),(early,L['vb'],A['verbs'],L['m'].get('dk'))); await ctx.close()
        # «Слышу сокращения»: the later answer to a phrase wins, even if that side is older as a whole
        acc=account(); acc['meta']['m']['hr']={'aa':NOW-2*H,'bb':-(NOW-60*H),'cc':NOW-70*H}; ctx,pg=await case(b,local({'hr':{'aa':-(NOW-90*H),'bb':NOW-3*H,'dd':NOW-4*H},'ts':NOW-H},{C1[0]:st(T+3,T-1)},{'1':{'on':1}},{'1':NOW-H},1),acc,errs); A,L=await state(pg)
        want={'aa':NOW-2*H,'bb':NOW-3*H,'cc':NOW-70*H,'dd':NOW-4*H}; ok('results of «Слышу сокращения» are joined by time',L['m'].get('hr')==want==A['meta']['m'].get('hr'),(L['m'].get('hr'),A['meta']['m'].get('hr'))); await ctx.close()
        # 1) a brand-new browser: the home page builds a plan before the account data arrives
        ctx,pg=await case(b,None,account(),errs,1500); A,L=await state(pg)
        for nm,m in (('account',A['meta']['m']),('device',L['m'])):
            ok(f'new browser, {nm}: 5 days of history kept',all(key(T-i) in m['days'] for i in range(1,6)),m['days'])
            ok(f'new browser, {nm}: settings, plans, journal, words kept',m.get('planLen')==25 and m.get('theme')=='dark' and m.get('pd')==[T-2,T-1] and len(m.get('wj',[]))==1 and len(m.get('gl',[]))==2,m)
        ok('new browser: cards are here',len(L['c'])==8)
        ok('new browser: a lost day is rebuilt from the unit',A['meta']['m']['days'].get(key(T-6),{}).get('a')==8,A['meta']['m']['days'])
        ok('new browser: streak is shown','6 дней' in (await pg.inner_text('#hStreak')),await pg.inner_text('#hStreak'))
        plan=L['m'].get('plan'); ok('new browser: the plan is built from the real progress',bool(plan) and plan['len']==25 and any(s['k']=='check' and s.get('ms') for s in plan['steps']),plan)
        # opening it again changes nothing (no endless rewriting)
        await pg.reload(); await pg.wait_for_function("document.querySelector('#sync')&&document.querySelector('#sync').dataset.s==='synced'"); await pg.wait_for_timeout(2200)
        ok('second start writes nothing',not await pg.evaluate('window.__writes||0'),await pg.evaluate('window.__writes||0')); await ctx.close()
        # 1b) a check failed on the device, the account still holds the older «закреплено» with its answers; and the other way round
        old={'md':[[T-20,10,10],[T-16,10,10]],'mc':{'c':1,'n':0,'d':T-1,'l':T-16}}; bad={'md':[],'mc':{'c':0,'n':0,'l':T}}
        for nm,here,there,newer in (('on this device',bad,old,1),('on this device, older copy newer',bad,old,0),('on another device',old,bad,1)):
            acc=account(); acc['u-1']['s'].update(there); loc=local(m={'ts':NOW},us={'1':{'on':1,**here}},ut={'1':NOW if newer else NOW-48*H},sy=1)
            ctx,pg=await case(b,loc,acc,errs); A,L=await state(pg); s=L['us']['1']; ok('a failed check '+nm+' is not undone by sync',s['mc'].get('c')==0 and s.get('md')==[] and A['u-1']['s']['mc'].get('c')==0,s)
            ok('and the topic is in work again: '+nm,await pg.evaluate("window.__eguMs('1').level")==0); await ctx.close()
        # 2) the history was already wiped in the account: rebuilt from the units
        acc=account(); acc['meta']['m']['days']={}; acc['meta']['m'].pop('sk')
        ctx,pg=await case(b,None,acc,errs); A,L=await state(pg)
        ok('wiped history is rebuilt',A['meta']['m']['days'].get(key(T-1),{}).get('a')==12 and key(T-6) in A['meta']['m']['days'],A['meta']['m']['days']); await ctx.close()
        # 3) real work on a never-synced device: both sides are joined
        loc=local({'days':{key(T):{'n':4,'nw':1,'q':0,'a':4,'w':1}},'sk':[T,T],'ts':NOW-1000,'mx':[[C1[0],T]],'msc':{'anam':{'b':60,'l':60,'d':T,'n':1}},'gl':[{'w':'fever','tr':'жар','b':0,'due':T,'ts':NOW-2000}]},
                  {C1[0]:st(T+9,T,3),C1[9]:st(T+1,T,1),C2[0]:st(T+1,T,1)},{'1':{'on':1,'e':{'ca':3,'cw':1},'r':'110','sd':[[T,3,1]]},'2':{'on':1}},{'1':NOW-1000,'2':NOW-1000})
        ctx,pg=await case(b,loc,account(),errs); A,L=await state(pg); m=A['meta']['m']; u=A['u-1']
        ok('join: days of both sides',len(m['days'])>=6 and m['days'][key(T)]['a']==4 and m['days'][key(T-1)]['a']==30,m['days'])
        ok('join: streak spans are one',m.get('sk')==[T-5,T],m.get('sk'))
        ok('join: settings of the account win over defaults',m['planLen']==25 and m['theme']=='dark',m)
        ok('join: mistakes and words of both',{x[0] for x in m['mx']}=={C1[0],C1[2]} and {x['w'] for x in m['gl']}=={'ward','nurse','fever'},[m['mx'],m['gl']])
        ok('join: medical scenario keeps the best result and the last run',m['msc']['anam']=={'b':90,'l':60,'d':T,'n':1},m.get('msc'))
        ok('join: cards of both, the later review wins',len(u['c'])==9 and u['c'][C1[0]][5]==T and u['c'][C1[1]][5]==T-1 and C2[0] in A['u-2']['c'],u['c'])
        ok('join: unit statistics are not reset',u['s']['e']['ca']==40 and len(u['s']['sd'])==3 and u['s']['on']==1,u['s']); await ctx.close()
        # the five steps of a topic: what was done on either device stays done, with the later day
        acc=account(); acc['u-1']['s'].update(th=T-9,li=T-2); acc['meta']['m']['lsPos']={'1:k':'p1','1:r':{'p0q':0},'2:k':'core'}
        ctx,pg=await case(b,local({'ts':NOW-1000,'lsPos':{'1:k':'sum','1:r':{}}},{C1[0]:st(T+9,T,3)},{'1':{'on':1,'th':T-4,'wr':T-1}},{'1':NOW-1000},1),acc,errs); A,L=await state(pg)
        for nm,x in (('account',A['meta']['m']),('device',L['m'])): ok(f'a finished lesson is not open again after a join, an unfinished one keeps its place, {nm}',x.get('lsPos')=={'1:k':'sum','1:r':{},'2:k':'core'},x.get('lsPos'))
        for nm,x in (('account',A['u-1']['s']),('device',L['us']['1'])): ok(f'the steps of a topic are joined, {nm}',[x.get(k) for k in ('th','li','wr')]==[T-4,T-2,T-1],x)
        await ctx.close()
        # 4) a deleted word stays deleted, also after another device joins
        ctx,pg=await case(b,None,account(),errs,hash_='#glossary')
        await pg.evaluate("window.__eguGlDel('nurse')"); await pg.wait_for_timeout(1800); A,L=await state(pg)
        old=account(); old['meta']['m']['gl'].append({'w':'x-ray','tr':'рентген','b':0,'due':T,'ts':NOW-5000})
        await ctx.close(); ctx,pg=await case(b,{**L},old,errs); A,L=await state(pg)
        ok('deleted word does not come back',{x['w'] for x in A['meta']['m']['gl']}=={'ward','x-ray'},A['meta']['m']['gl']); await ctx.close()
        # 5) «Сбросить всё» really resets: the old account copy must not return
        ctx,pg=await case(b,None,account(),errs,hash_='#prefs'); await pg.click('#reset'); await pg.click('#mYes'); await pg.wait_for_timeout(2500); A,L=await state(pg)
        ok('reset: account is empty',not A['meta']['m']['days'] and not A['u-1']['c'],A)
        await pg.reload(); await pg.wait_for_timeout(3500); A2,L2=await state(pg); ok('reset: stays empty after a restart',not L2['c'] and not A2['meta']['m']['days'],L2['c'])
        dev2=local({'days':account()['meta']['m']['days'],'ts':NOW-5*H},{i:st(T+3,T-1) for i in C1[:8]},{'1':{'on':1}},{'1':NOW-5*H},1)
        await ctx.close(); ctx,pg=await case(b,dev2,A,errs); A3,L3=await state(pg); ok('reset reaches the other device',not L3['c'] and not A3['u-1']['c'],[L3['c']]); await ctx.close()
        # 5b) the browser's cache answers first, and it is empty; the learner already does something; then the server answers
        ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(MOCK%(json.dumps(account()),200)); await ctx.add_init_script('window.__cacheFirst=1;')
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+'#home'); await pg.wait_for_selector('.plan-home'); await pg.wait_for_timeout(1200)
        await pg.evaluate("window.__eguTouch()"); await pg.wait_for_function("document.querySelector('#sync').dataset.s==='synced'",timeout=15000); await pg.wait_for_timeout(2600); A,L=await state(pg)
        ok('empty cache first: history and settings survive',len(L['m']['days'])>=6 and L['m'].get('planLen')==25 and L['m'].get('theme')=='dark' and len(A['meta']['m']['days'])>=6 and A['meta']['m'].get('theme')=='dark',[L['m'],A['meta']['m']])
        ok('empty cache first: the plan is built again',L['m']['plan']['len']==25 and len(L['c'])==8,L['m'].get('plan')); await ctx.close()
        # 5c) a word training is running when the account copy arrives, and later when the page comes back to the front
        acc=account(); loc=local({'gl':acc['meta']['m']['gl'],'ts':NOW-5000}); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(MOCK%(json.dumps(acc),2500)); await ctx.add_init_script("if(!sessionStorage.getItem('__s')){sessionStorage.setItem('__s','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(loc))+");}window.__gets=0;")
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+'#glossary'); await pg.click('#glGo'); await pg.wait_for_function("document.querySelector('#sync').dataset.s==='synced'",timeout=15000); await pg.wait_for_timeout(300)
        await pg.evaluate('window.__eguBack()'); await pg.wait_for_timeout(300)
        before={x['w']:x['b'] for x in acc['meta']['m']['gl']}; await answer_word(pg); await pg.wait_for_timeout(1800); A,L=await state(pg)
        ok('word training keeps its answers after a join',any(x['b']>before[x['w']] for x in L['m']['gl']) and any(x['b']>before[x['w']] for x in A['meta']['m']['gl']),[before,L['m']['gl'],A['meta']['m']['gl']]); await ctx.close()
        # 6) website, GitHub Gist: «Отправить» from a phone with little progress must keep what the Mac has sent
        acc=account(); gist={'v':1,'c':acc['u-1']['c'],'us':{'1':acc['u-1']['s']},'ut':{'1':NOW-24*H},'vb':{},'vts':0,'m':acc['meta']['m'],'at':NOW-24*H}; sent=[]
        async def api(route):
            r=route.request; hd={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
            if r.method=='OPTIONS': return await route.fulfill(status=204,headers=hd)
            if r.method=='PATCH': sent.append(json.loads(list(json.loads(r.post_data)['files'].values())[0]['content']))
            await route.fulfill(status=200,headers=hd,content_type='application/json',body=json.dumps({'id':'g1','files':{'grammar-progress.json':{'content':json.dumps(gist)}}}))
        loc=local({'days':{key(T):{'n':4,'nw':1,'q':0,'a':4,'w':1}},'ts':NOW-1000},{C2[0]:st(T+1,T,1)},{'2':{'on':1}},{'2':NOW-1000})
        ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('https://api.github.com/**',api)
        await ctx.add_init_script("if(!sessionStorage.getItem('__s')){sessionStorage.setItem('__s','1');localStorage.setItem('egu5.gist',JSON.stringify({t:'x',id:'g1'}));localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(loc))+");}")
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(SITE+'#prefs'); await pg.click('#gsPush'); await pg.wait_for_function("document.querySelector('#gsSt').innerText.includes('отправлен')")
        o=sent[0] if sent else {'c':{},'m':{'days':{}}}; ok('gist: sending joins both devices',len(o['c'])==9 and len(o['m']['days'])>=6 and o['m'].get('planLen')==25,o['m'])
        await pg.click('#gsPull'); await pg.wait_for_selector('#mMrg'); await pg.click('#mMrg'); await pg.wait_for_timeout(600)
        L=await pg.evaluate("JSON.parse(localStorage.getItem('egu5.progress.v1'))"); ok('gist: loading with «Объединить» keeps the local card',C2[0] in L['c'] and len(L['c'])==9,len(L['c']))
        # 6b) phone: «Загрузить → Заменить»; then the Mac works on and sends; then the phone sends: the Mac's new work stays
        await pg.click('#gsPull'); await pg.wait_for_selector('#mYes'); await pg.click('#mYes'); await pg.wait_for_timeout(500)
        gist['c'][C1[10]]=st(T+2,T,1); gist['ut']['1']=NOW+1; sent.clear(); await pg.goto(SITE+'#home'); await pg.goto(SITE+'#prefs'); await pg.click('#gsPush'); await pg.wait_for_function("document.querySelector('#gsSt').innerText.includes('отправлен')")
        ok('gist: after «Заменить» later work of the other device is kept',sent and C1[10] in sent[0]['c'] and len(sent[0]['c'])==9,sent and list(sent[0]['c']))
        await ctx.unroute('https://api.github.com/**'); await ctx.route('https://api.github.com/**',lambda r:r.abort()); await pg.click('#gsPush'); await pg.wait_for_selector('#gsSt .bad-t'); await pg.wait_for_timeout(300)
        ok('gist: a failed sending is not reported as sent','отправлен' not in await pg.inner_text('#gsSt'),await pg.inner_text('#gsSt'))
        # 7) the offline copy: an outdated pack is not counted as saved, is downloaded again; without the network it does not break the voice
        await pg.evaluate("navigator.serviceWorker.ready"); await pg.reload(); await pg.wait_for_timeout(800)
        R=await pg.evaluate("""async()=>{const J=await(await fetch('audio/index.json')).json(),i=J.p.indexOf('u003'),e=Object.entries(J.k).filter(x=>x[1][0]===i).sort((a,b)=>b[1][1]-a[1][1])[0][1],u=new URL('audio/u003.mp3',location.href).href,c=await caches.open('egu-audio-v1'),b=await(await fetch(u)).arrayBuffer();
          await c.put(new Request(u),new Response(b.slice(0,e[1]+10),{headers:{'content-type':'audio/mpeg'}}));return b.byteLength;}""")
        ph=next(a for x in U if str(x['id'])=='3' for a in [y.get('full') for y in x['c']] if a)
        await ctx.set_offline(True); r=await pg.evaluate("async t=>{const J=await caches.open('egu-audio-v1');const k=new URL('audio/u003.mp3',location.href).href;await J.put(new Request(k),new Response(new ArrayBuffer(10),{headers:{'content-type':'audio/mpeg'}}));try{return await __eguPlay(t)}catch(e){return 'ERR '+e}}",ph); ok('an outdated pack without the network: the voice of the device is used',r is False,r)
        await ctx.set_offline(False); await pg.goto(SITE+'#home'); await pg.goto(SITE+'#prefs'); await pg.wait_for_function("/\\d+ МБ/.test(document.querySelector('#offDl')?.textContent||'')"); n0=await pg.inner_text('#offDl'); await pg.click('#offDl')
        await pg.wait_for_function("document.querySelector('#offSt').textContent.includes('Вся озвучка')",timeout=240000); n=await pg.evaluate("caches.open('egu-audio-v1').then(c=>c.match('audio/u003.mp3')).then(r=>r.arrayBuffer()).then(b=>b.byteLength)"); ok('an outdated pack is downloaded again for offline',n==R,(n0,n,R))
        # 8) an outdated cached audio pack is replaced when the index needs more bytes than it has
        await pg.evaluate("navigator.serviceWorker.ready"); await pg.reload(); await pg.wait_for_timeout(800)
        n=await pg.evaluate("(async()=>{const u=new URL('audio/u001.mp3',location.href).href;const c=await caches.open('egu-audio-v1');const b=await(await fetch(u)).arrayBuffer();await c.put(new Request(u),new Response(b.slice(0,1000),{headers:{'content-type':'audio/mpeg'}}));const r=await window.__eguPack('u001');await new Promise(z=>setTimeout(z,700));return [r,b.byteLength,(await(await c.match(u)).arrayBuffer()).byteLength];})()")
        ok('outdated audio is fetched again and the cache is renewed',n[0]==n[1]==n[2],n); await ctx.close()
        await b.close()
    print('errors',errs[:10]); sys.exit(1 if fails or errs else 0)
asyncio.run(main())
