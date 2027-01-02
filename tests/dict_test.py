"""Dictionary: hold any word (a button is not pressed), meaning in the sentence, forms, expressions, Russian -> English, tasks do not give answers away,
saving, the search page, a swipe / Escape, the switch, the big dictionary offline (site)."""
import asyncio, json, os, re, sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP, SITE, ls_answer
from playwright.async_api import async_playwright
SH=os.path.join(HERE,'shots','dict')+'/'; os.makedirs(SH,exist_ok=True)
bad=[]
def ok(c,name,x=''):
    print('ok  ' if c else 'FAIL',name,'' if c else x)
    if not c: bad.append(name)
PT="""async([sel,word])=>{for(const e of document.querySelectorAll(sel)){if(!e.getClientRects().length||!e.textContent.includes(word))continue;e.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,120));
 const w=document.createTreeWalker(e,4);while(w.nextNode()){const i=w.currentNode.data.indexOf(word);if(i<0)continue;const r=document.createRange();r.setStart(w.currentNode,i);r.setEnd(w.currentNode,i+word.length);const b=r.getClientRects()[0];return[b.left+b.width/2,b.top+b.height/2,b.left+4,b.right-4];}}return null;}"""
async def hold(pg,sel,word,ms=500,slide=None):
    p=await pg.evaluate(PT,[sel,word]); assert p,(sel,word)
    c=await pg.context.new_cdp_session(pg); t=lambda k,x=None,y=None:c.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[] if x is None else [{'x':x,'y':y}]})
    await t('touchStart',p[0],p[1]); await pg.wait_for_timeout(ms); seen=await pg.evaluate("document.querySelector('#dxHl')?.innerText||''")
    if slide:
        q=await pg.evaluate(PT,[sel,slide]); await t('touchMove',q[0],q[1]); await pg.wait_for_timeout(60)
    await t('touchEnd'); await pg.wait_for_timeout(250); return seen
opened=lambda pg:pg.evaluate("!!document.querySelector('#dx:not([hidden])')")
async def text(pg):
    await pg.wait_for_function("(()=>{const m=document.querySelector('#dxM');return m&&!m.querySelector('.spin')&&m.innerText})()",timeout=15000); return await pg.inner_text('#dxM')
close=lambda pg:pg.keyboard.press('Escape')
prog=lambda pg:pg.evaluate("window.__eguFlush&&window.__eguFlush(),JSON.parse(localStorage.getItem('egu5.progress.v1')||'{}')")
async def rule(pg):
    """The rule of the open topic on one page, every case open."""
    await pg.wait_for_selector('#lesson, #rule')
    if await pg.query_selector('#lesson'): await pg.click('#lesson [data-lm="sum"]')
    if await pg.inner_text('#rule [data-acall]')=='Открыть всё': await pg.click('#rule [data-acall]')
    await pg.wait_for_selector('.ex .en')
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#u-7'); await rule(pg); await pg.wait_for_function('window.__eguDx'); await pg.evaluate("__eguDx.load('core')")
        # --- a word in an example: the meaning of this very sentence
        seen=await hold(pg,'.ex .en','passed'); t=await text(pg)
        ok(seen=='сдать','short translation while the finger holds',seen)
        ok('pass' in t and 'passed — 2-я и 3-я форма' in t and t.index('сдать')<t.index('Другие значения')<t.index('проходить'),'form and meaning in the sentence',t[:200])
        await pg.screenshot(path=SH+'word.png')
        await pg.click('#dx [data-dxsave="pass"]'); await close(pg); await pg.wait_for_timeout(500); g=(await prog(pg))['m'].get('gl',[])
        ok(any(x['w']=='pass' and 'anatomy exam' in x['ctx'] and x['u']=='7' and 'сдать' in x['tr'] for x in g),'saved with translation, sentence and unit',g)
        # --- a button: the word opens, the button is not pressed; a short tap still works
        await hold(pg,'button','Карточки'); t=await text(pg)
        ok('card' in t and await pg.evaluate("document.querySelector('.stp .on').dataset.t")=='theory','a held button is not pressed',t[:80]); await close(pg)
        await pg.evaluate("document.querySelector('.stp button[data-t=listen]').scrollIntoView({block:'center'})")
        await pg.tap('.stp button[data-t="listen"]'); await pg.wait_for_timeout(200)
        ok(not await opened(pg) and await pg.evaluate("document.querySelector('.stp .on').dataset.t")=='listen','a tap on a button works as before')
        # --- every open task of a lesson is a task: the card of a word shows no examples, the Russian line of a gap is not translated at once
        T=[]; held=0
        for u in ('7','5','35'):
            await pg.evaluate("h=>{location.hash='#home';location.hash=h}",'#u-'+u); await pg.wait_for_selector('.stp'); await pg.click('.stp button[data-t="theory"]')
            if await pg.query_selector('#rule'): await pg.click('#rule [data-lm="full"]')
            await pg.click('#lsGo')
            for _ in range(60):
                L=await pg.evaluate('window.__eguLs()')
                if L['key']=='sum': break
                if L['k']=='q':
                    T.append((u,L['key'],*await pg.evaluate("()=>{const g=(q,f)=>{const e=document.querySelector('.lsr .fc '+q);return e?!!f(e):null};return [g('.fr',__eguDx.task),g('.ruh',__eguDx.gate)]}")))
                    w=next((w for w in re.findall(r'[a-z]{5,}',re.sub(r'\*\*.*?\*\*','',L['c']['f'])) if w not in ('there','their','about')),None) if '___' in L['c']['f'] else None
                    if w and held<2:
                        await hold(pg,'.lsr .fr',w); t=await text(pg); held+=1; ok('Примеры' not in t and 'seen' not in t,'an open question is not answered by the examples: '+w,t[:200]); await close(pg)
                    await ls_answer(pg)
                await pg.click('#lsNx')
        ok(len(T)>30 and held and all(x[2] is not False and x[3] is not False for x in T),'open tasks do not give their answers away',[x for x in T if x[2] is False or x[3] is False][:6])
        await pg.evaluate("location.hash='#home';location.hash='#u-7'"); await pg.wait_for_selector('.stp'); await pg.click('.stp button[data-t="theory"]')
        await rule(pg)
        # --- a phrase
        await hold(pg,'.ex .en','technical',slide='problem'); t=await text(pg); ok('technical problem' in t and 'По словам' in t,'sliding on takes a phrase',t[:120]); await close(pg)
        # --- a scroll is not a hold
        c=await ctx.new_cdp_session(pg); q=await pg.evaluate(PT,['.ex .en','technical'])
        await c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':q[0],'y':q[1]}]})
        for d in (12,40,80): await c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':q[0],'y':q[1]-d}]}); await pg.wait_for_timeout(30)
        await pg.wait_for_timeout(450); await c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); await pg.wait_for_timeout(150); ok(not await opened(pg),'scrolling opens nothing')
        # --- chips, back, closing
        await pg.evaluate("__eguDx.open('begin')"); await text(pg); await pg.click('#dxM .dx-c:has-text("finish")'); t=await text(pg); ok('заканчивать' in t,'an antonym opens',t[:80])
        await pg.click('#dx [data-dxback]'); ok('begin' in await text(pg) and await pg.evaluate("document.querySelector('[data-dxback]').hidden"),'back to the first word')
        await pg.mouse.click(195,30); await pg.wait_for_timeout(100); ok(not await opened(pg),'a tap beside closes')
        # --- lookups
        R=await pg.evaluate("""async()=>{await Promise.all(['core','base','ru'].map(__eguDx.load));const D=__eguDx,f=(w,p)=>(D.find(w,p)[0]||{}).w,ru=w=>D.ru(w).o.map(x=>x.w);
          return{went:f('went'),children:f('children'),studies:f('studies'),wound:f('wound'),building:f('building'),fit:[D.fit('patient','Будь терпеливым.'),D.fit('patient','Пациента осмотрели.'),D.fit('ward','Он лежит в палате.')],
           ex:[D.expr("I'm looking forward to the weekend.",4)[0],D.expr('Could you turn the light off?',10)[0],D.expr('He goes on holiday every year.',3)[0]||''],angina:D.find('angina')[0].t,ru:[ru('пациентами')[0],ru('если')[0],ru('уже')[0],ru('ангина')[0]],
           s:[D.search('ghbdtn').hit,D.search('руддщ').hit,D.search('recieve').s[0],D.search('appo').s[0]],all:[...document.querySelectorAll('x')].length}}""")
        ok([R[k] for k in ('went','children','studies','wound','building')]==['go','child','study','wound','building'],'forms of words',R)
        ok(R['fit']==['терпеливый','пациент','палата'],'the Russian line chooses the meaning',R['fit']); ok(R['ex']==['look forward to','turn off',''],'expressions in a sentence',R['ex'])
        ok(R['angina']=='стенокардия' and R['ru']==['patient','if','already','tonsillitis'],'Russian to English, false friends',[R['angina'],R['ru']]); ok(R['s']==['привет','hello','receive','appointment'],'wrong keyboard, typo, beginning of a word',R['s'])
        # --- every word of the units is in the dictionary
        miss=await pg.evaluate("""async()=>{const U=await(await fetch('data/units.json')).json(),m={};for(const u of U)for(const p of u.p)for(const [en] of p.e||[])for(const w of en.replace(/\\*\\*/g,'').match(/[A-Za-zÀ-ɏ]+(?:['’-][A-Za-zÀ-ɏ]+)*/g)||[])if(/^[a-z]/.test(w)&&w.length>1&&!__eguDx.find(w).length)m[w]=1;return Object.keys(m)}""")
        S=await pg.evaluate("['tire','spectacle','paediatric','license','tyre'].map(w=>{const e=__eguDx.find(w)[0];return[e.w,e.t]})")
        ok([x[0] for x in S]==['tire','spectacle','paediatric','license','tyre'] and all(w in S[i][1] for i,w in enumerate(['утомлять','зрелище','детский','выдавать лицензию','шина'])),'a word with a meaning of its own is not sent to another word',S)
        ok(len(miss)<=8,'words of all lesson examples are known',miss); print('    not found:',miss)
        # --- a task waits for an answer: Russian is not translated at once, forms are hidden
        cards=await pg.evaluate("__eguCards('7')"); seed=[c for c in cards if c['y']=='t'][:1]+[c for c in cards if c['y']=='g' and '(' in c['f']][:1]
        await pg.evaluate("__eguDx.open('lose')"); ok('lost' in await pg.inner_text('.dx-vf'),'forms of a verb are shown'); await close(pg)
        for c0 in seed:
            await pg.evaluate("""([id])=>{const k='egu5.progress.v1',P=JSON.parse(localStorage.getItem(k));const t=Math.floor(Date.now()/864e5);P.c={[id]:[t-1,3,250,2,0,t-4]};P.us={'7':{on:1}};P.m.newPerDay=0;P.m.ts=Date.now();P.m.tw=false;localStorage.setItem(k,JSON.stringify(P));}""",[c0['id']])
            pg2=await ctx.new_page(); pg2.on('pageerror',lambda e:errs.append(str(e))); await pg2.goto(APP+'#review'); await pg2.wait_for_selector('main .btn'); 
            if not await pg2.query_selector('.fc'): await pg2.evaluate("(document.querySelector('#app [data-primary]')||document.querySelector('#app .btn.pri')).click()")
            await pg2.wait_for_selector('.fc'); await pg2.evaluate("__eguDx.load('core')")
            if c0['y']=='t':
                w=max(re.findall('[А-Яа-яё]+',c0['f']),key=len); await hold(pg2,'.fc .fr',w); t=await text(pg2); ok('Сначала попробуй' in t and not re.search('[A-Za-z]',t),'the answer is not given away',t[:120])
                await pg2.click('#dx [data-dxgo]'); ok(re.search('[A-Za-z]{2}',await text(pg2)),'still can be opened on purpose'); await close(pg2)
            else:
                w=re.search(r'\(([a-z]+)',c0['f'])[1]; await hold(pg2,'.fc .fr',w); t=await text(pg2); ok('после ответа' in t and not await pg2.query_selector('.dx-vf'),'forms stay hidden before the answer',t[:160]); await close(pg2)
            await pg2.close()
        # --- the page
        await pg.goto(APP+'#home'); await pg.evaluate("location.hash='#glossary'"); await pg.wait_for_selector('#dxQ'); await pg.fill('#dxQ','kidney'); await pg.wait_for_function("document.querySelector('#dxPg')?.innerText.includes('почка')")
        await pg.click('#dxPg [data-dxsave]'); await pg.wait_for_timeout(100); ok('kidney' in await pg.inner_text('#glBox'),'saved from the page, seen in own words'); await pg.screenshot(path=SH+'page.png')
        await pg.fill('#dxQ','qwrtpsdf'); await pg.wait_for_timeout(500); ok('нет в словаре' in await pg.inner_text('#dxR'),'an unknown word is said plainly',await pg.inner_text('#dxR'))
        # --- voice: a word, a slow word, a sentence; every word and every example has a recording
        rec=await pg.evaluate("__eguDx.audit()"); ok(not rec,'all words, expressions and examples are recorded',rec[:8])
        await pg.evaluate("__eguDx.open('patient')"); await text(pg)
        await pg.evaluate("(()=>{window.__pl=[];const o=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!/^data:/.test(this.src))__pl.push(Math.round(this.playbackRate*100));return o.call(this)}})()")
        await pg.click('#dxM .dx-say'); await pg.wait_for_function("__pl.length===1",timeout=9000); await pg.wait_for_function("!document.querySelector('.dx-say.on')",timeout=9000); await pg.click('#dxM .dx-slow'); await pg.wait_for_function("__pl.length===2",timeout=9000)
        r=await pg.evaluate("__pl"); ok(r[1]<75<r[0],'the word is spoken, and slowly too',r)
        t=await text(pg); ok('/ˈpeɪʃənt/' in t and 'Be patient, it takes time.' in t and 'Будь терпеливым, на это нужно время.' in t,'every meaning has its sentence',t[:300]); await close(pg)
        # --- a whole sentence: known from the lesson, or translated online; mistakes of the service are said plainly
        calls=[]; mode={'k':'ok'}
        async def mm(r):
            calls.append(r.request.url)
            if mode['k']=='off': return await r.abort()
            if mode['k']=='limit': return await r.fulfill(json={'responseData':{'translatedText':'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY'},'quotaFinished':True},headers={'Access-Control-Allow-Origin':'*'})
            await r.fulfill(json={'responseData':{'translatedText':'чужая похожая фраза','match':.9},'quotaFinished':False,'matches':[{'translation':'чужая похожая фраза','created-by':'Kuzz','match':.9},{'translation':'I was in hospital &amp; slept.' if 'ru%7Cen' in r.request.url or 'ru|en' in r.request.url else 'Где находится приёмный покой?','created-by':'MT!','match':.85}]},headers={'Access-Control-Allow-Origin':'*'})
        await ctx.route('**/api.mymemory.translated.net/**',mm); await pg.evaluate("window.EGU_SITE=1"); await pg.evaluate("location.hash='#u-7'"); await rule(pg)
        await hold(pg,'.ex .en','passed'); await text(pg); await pg.click('[data-dxsen]'); t=await text(pg); ok("I've passed my anatomy exam!" in t and 'Я сдал экзамен по анатомии!' in t and not calls,'a sentence of the lesson: its own translation, nothing is sent',t[:200]); await close(pg)
        await pg.evaluate("location.hash='#glossary'"); await pg.wait_for_selector('#dxQ'); await pg.fill('#dxQ','Where is the emergency department?'); await pg.wait_for_timeout(400); ok(not calls,'nothing is sent while typing')
        await pg.press('#dxQ','Enter'); await pg.wait_for_function("document.querySelector('#dxPg')?.innerText.includes('приёмный покой')",timeout=9000);
        ok(await pg.evaluate("(()=>{const i=document.querySelector('#dxQ');return i.scrollHeight<=i.clientHeight+1})()"),'the field shows the whole sentence'); ok(len(calls)==1 and 'MyMemory' in await pg.inner_text('#dxPg'),'a typed sentence is translated, the source is named',calls)
        await pg.fill('#dxQ','Я лежал в больнице и спал.'); await pg.press('#dxQ','Enter'); await pg.wait_for_function("document.querySelector('#dxPg')?.innerText.includes('I was in hospital & slept.')",timeout=9000); ok(await pg.query_selector('#dxPg .dx-say'),'Russian to English, with voice')
        n=len(calls); await pg.fill('#dxQ','кашель и'); await pg.wait_for_timeout(500); ok(len(calls)==n and await pg.query_selector('.dx-go'),'Russian words are not sent while typing either',calls[n:])
        await pg.fill('#dxQ','constructor'); await pg.wait_for_timeout(400); ok(not errs and (await pg.inner_text('#dxPg #dxT') if await pg.query_selector('#dxPg #dxT') else 'constructor').lower()=='constructor','a word that is also a method of the language',errs)
        n=len(calls); await pg.fill('#dxQ','Where is the emergency department?'); await pg.press('#dxQ','Enter'); await pg.wait_for_function("document.querySelector('#dxPg')?.innerText.includes('приёмный покой')"); ok(len(calls)==n,'the second time from memory')
        mode['k']='limit'; await pg.fill('#dxQ','My head hurts since morning today.'); await pg.press('#dxQ','Enter'); await pg.wait_for_function("document.querySelector('#dxPg')?.innerText.includes('на сегодня закончился')",timeout=9000)
        mode['k']='off'; await pg.fill('#dxQ','My arm hurts since morning today.'); await pg.press('#dxQ','Enter'); await pg.wait_for_function("document.querySelector('[data-dxtry]')",timeout=9000); ok('По словам' in await pg.inner_text('#dxPg'),'limit and no answer: said plainly, the words stay')
        P=await pg.evaluate("__eguDx.parts('Привет, как дела у тебя сегодня? '.repeat(40)).map(x=>new TextEncoder().encode(x).length)"); ok(max(P)<=500 and len(P)>3,'a long text goes in parts',P)
        # --- the switch
        await pg.evaluate("location.hash='#prefs'"); await pg.wait_for_selector('#pGl'); await pg.evaluate("document.querySelector('#pGl').click()"); await pg.evaluate("location.hash='#u-7'"); await rule(pg)
        await hold(pg,'.ex .en','passed'); ok(not await opened(pg),'can be switched off'); await ctx.close()
        # --- computer: click in an example, double click elsewhere, Escape
        ctx=await b.new_context(viewport={'width':1280,'height':800}); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+'#u-7'); await rule(pg)
        q=await pg.evaluate(PT,['.ex .en','passed']); await pg.mouse.click(q[0],q[1]); t=await text(pg); await pg.wait_for_timeout(100); r=await pg.evaluate("(()=>{const r=document.querySelector('#dxIn').getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]})()")
        ok('сдать' in t and r[0]>=0 and r[1]>=0 and r[2]<=1280 and r[3]<=800 and not(r[0]<q[0]<r[2] and r[1]<q[1]<r[3]),'the window stands beside the word',r); await pg.screenshot(path=SH+'desktop.png'); await close(pg); ok(not await opened(pg),'Escape closes')
        await ctx.close()
        # --- a long translation arrives late: the window near the bottom edge moves up and stays on the screen
        ctx=await b.new_context(viewport={'width':1280,'height':800}); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        async def late(r): await asyncio.sleep(1); await r.fulfill(json={'responseData':{'translatedText':'Очень длинный перевод предложения. '*22,'match':1},'quotaFinished':False,'matches':[]},headers={'Access-Control-Allow-Origin':'*'})
        await ctx.route('**/api.mymemory.translated.net/**',late); await pg.goto(APP+'#u-7'); await rule(pg); await pg.evaluate("window.EGU_SITE=1"); await pg.evaluate("Promise.all(['core','base','ru'].map(__eguDx.load))")
        B="(()=>{const r=document.querySelector('#dxIn').getBoundingClientRect();return[Math.round(r.top),Math.round(r.bottom)]})()"; q="Zorbles wibbly"
        await pg.evaluate("q=>__eguDx.openAt(q,{left:300,right:420,top:100,bottom:120})",q); r0=await pg.evaluate(B); y=800-8-10-(r0[1]-r0[0])-4 # just enough room under the word for the short window
        await pg.evaluate("([q,y])=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));__eguDx.openAt(q,{left:300,right:420,top:y-20,bottom:y})}",[q,y]); r0=await pg.evaluate(B)
        await pg.wait_for_function("document.querySelector('#dxTr')?.textContent.includes('Очень длинный')",timeout=9000); await pg.wait_for_timeout(100); r=await pg.evaluate(B); print('   ',r0,r); ok(r[0]>=0 and r[1]<=800 and r[1]-r[0]>r0[1]-r0[0],'the window stays on the screen after a late translation',(r0,r)); await ctx.close()
        # --- while a task waits: no translation of a whole phrase, no question to the AI with the sentence of the task
        ctx=await b.new_context(viewport={'width':390,'height':844}); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); sent=[]
        async def mm(r): sent.append(r.request.url); await r.fulfill(json={'responseData':{'translatedText':'The answer is ready' if 'ru%7Cen' in r.request.url or 'ru|en' in r.request.url else 'Перевод готов','match':1},'matches':[]},headers={'Access-Control-Allow-Origin':'*'})
        await ctx.route('**/api.mymemory.translated.net/**',mm); await pg.goto(APP+'#u-7'); await rule(pg); await pg.evaluate("window.EGU_SITE=1"); await pg.evaluate("Promise.all(['core','base','ru'].map(__eguDx.load))")
        U7=next(u for u in json.load(open(os.path.join(HERE,'..','data','units.json'))) if str(u.get('id'))=='7'); c0=next(c for c in U7['c'] if c['y']=='t'); L=[c0['a'][0],re.sub(r'\s*\(.*','',c0['f']).strip()]; print('   ',L)
        async def view(w,quiet):
            await pg.evaluate("([w,q])=>__eguDx.openAt(w,null,{quiet:q,ctx:q?null:{en:w,ru:'',u:'7'}})",[w,quiet]); t=await text(pg); await pg.wait_for_timeout(250); t=await text(pg); await close(pg); return t
        for w in [L[0],'Zorbles wibbly','Он забыл мне перезвонить']:
            sent.clear(); a=await view(w,1); k=len(sent); c=await view(w,0)
            ok('после ответа' in a and 'По словам' in a.replace('ПО СЛОВАМ','По словам') and k==0 and not re.search('Перевод готов|The answer|'+re.escape(L[1]),a),'a phrase of an open task: only word by word',(w,a[:200],k)); ok(bool(re.search('Перевод готов|The answer|'+re.escape(L[1]),c)),'after the answer it is translated',(w,c[:200]))
        pa=await ctx.new_page(); pa.on('pageerror',lambda e:errs.append(str(e))); await pa.add_init_script("window.claude={use:async()=>({json:()=>Promise.reject({code:'x'})})}"); await pa.goto(APP+'#u-7'); await rule(pa); await pa.evaluate("Promise.all(['core','base'].map(__eguDx.load))"); H=[]
        for q in (1,0): await pa.evaluate("q=>__eguDx.openAt('Zorblesque',null,{quiet:q})",q); await pa.wait_for_selector('#dx .dx-a'); H.append(await pa.locator('#dx [data-dxai]').count()); await close(pa)
        ok(H==[0,1],'no «ask the AI» in an open task',H); await pa.close()
        # --- a crossed out word is not a part of the sentence
        t=await pg.evaluate("""()=>{const d=document.createElement('p');d.style.cssText='position:fixed;left:20px;top:200px;z-index:99;background:#fff';d.innerHTML='She <del>goed</del> <ins>went</ins> home early';document.body.appendChild(d);const at=q=>{const r=d.querySelector(q).getBoundingClientRect();return __eguDx.hit(r.left+r.width/2,r.top+r.height/2);},o=[at('ins'),at('del')];d.remove();return o;}""")
        ok(t[0] and 'goed' not in t[0] and 'went' in t[0] and 'goed' in (t[1] or ''),'a crossed out word is skipped',t); await ctx.close()
        # --- two quick taps while the index of the voice is still loading: the last word sounds, not the first
        ctx=await b.new_context(viewport={'width':390,'height':844}); pg=await ctx.new_page()
        async def slow(r): await asyncio.sleep(.6); await r.continue_()
        await ctx.route('**/audio/dict.json',slow); await pg.goto(APP+'#glossary'); await pg.wait_for_selector('#dxQ')
        R=await pg.evaluate("async()=>{const a=__eguDx.say('kidney'),b=__eguDx.say('patient');return Promise.all([a,b])}"); ok(R[0]==0 and R[1]!=0,'the newest tap is spoken',R); await ctx.close()
        # --- the site: the big dictionary is there without the internet
        ctx=await b.new_context(viewport={'width':390,'height':844}); pg=await ctx.new_page(); await pg.goto(SITE+'#glossary'); await pg.wait_for_function("navigator.serviceWorker.controller",timeout=30000); await pg.reload(); await pg.wait_for_selector('#dxQ')
        await pg.evaluate("Promise.all(['core','base','ru'].map(__eguDx.load))"); await pg.wait_for_function("caches.open('egu-dict-v1').then(c=>c.keys()).then(k=>k.length===2)"); await ctx.set_offline(True); await pg.reload(); await pg.wait_for_selector('#dxQ')
        await pg.fill('#dxQ','reluctant'); await pg.wait_for_function("document.querySelector('#dxPg')?.innerText.includes('неохотный')",timeout=15000); ok(True,'works offline')
        # --- the voice of the dictionary does not change the counter of the lessons' voice
        await ctx.set_offline(False); L={}
        for e in json.load(open(os.path.join(HERE,'..','audio','index.json')))['k'].values(): L[e[0]]=max(L.get(e[0],0),e[1]+e[2])
        mb=sum(L.values())/1e6; await pg.evaluate("__eguDx.say('patient')"); await pg.evaluate("location.hash='#prefs'"); await pg.wait_for_function("/\\d+ МБ/.test(document.querySelector('#offDl')?.textContent||'')")
        t=await pg.inner_text('#offDl'); v=int(re.search(r'(\d+) МБ',t)[1]); ok(mb-25<v<=mb+1,'offline size: lessons only, not the dictionary',(t,mb)); await b.close()
    print('errors',errs); 
    if bad or errs: sys.exit(1)
    print('DICT OK')
asyncio.run(main())
