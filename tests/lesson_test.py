"""A topic is a system: five steps (Урок, Карточки, Тест, Аудио, Речь), and the lesson of every topic has the same five parts in the same order.
One thought or one task on the screen, one main button, the next step is always named. Nothing of the theory is lost: every paragraph, table and example
of data/units.json stands both in the lesson and on the rule page."""
import os, sys, json, asyncio, re
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from common import CHROME, APP, SITE, step, ls_answer
from playwright.async_api import async_playwright
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8')); UB={u['id']:u for u in U}
bad=[]
def ok(n,c,x=''):
    print('ok  ' if c else 'FAIL',n,x if not c else '')
    if not c: bad.append(n)
LONG=['1','6','14','31','45','62','69','86','121','135','A2','A4','A7']      # short and long ones, tables of 2, 3 and 4 columns
ONE="""()=>{const v=e=>e.getClientRects().length>0;return {main:[...document.querySelectorAll('#app .btn.pri')].filter(v).length,h:document.documentElement.scrollHeight/innerHeight,w:document.documentElement.scrollWidth,
  b:(()=>{const e=[...document.querySelectorAll('#app .btn.pri,#app #lqSkip')].filter(v)[0];return e?e.getBoundingClientRect().bottom/innerHeight:9})()}}"""

def own(p):
    """The example that the check of the part asks about: it is not shown before the check, the check shows it."""
    q=p.get('q') or {}; t=q['s'][0].replace('*','')[:20] if q.get('s') else ''
    return q['e'] if 'e' in q else next((i for i,e in enumerate(p['e']) if t and e[0].replace('*','').startswith(t)),-1)

def parts(S):
    """What is wrong with the steps of a lesson: {topic: [...]}"""
    out={}
    for u in U:
        s=S[u['id']]; e=[]; ch=[x['ch'] for x in s]
        if ch!=sorted(ch) or set(ch)!={0,1,2,3,4}: e.append('the five parts: '+str(sorted(set(ch))))
        if s[0]['key']!='sit' or s[-1]['key']!='sum' or len({x['key'] for x in s})!=len(s): e.append('begins with the situation, ends with the result, every key once')
        for i,p in enumerate(u['p']):
            g=[x['g'] for x in s if x['k']=='part' and x['i']==i]; at=0
            for x in g:
                if x['d'][0]!=at: e.append(f'part {i}: paragraphs')
                at=x['d'][1]
            if at!=len(p['d']) or sum(1 for x in g if x['x'])!=(1 if p['x'] else 0) or sum(1 for x in g if x['e'])!=(1 if len(p['e'])>(own(p)>=0) else 0): e.append(f'part {i}: a paragraph, the table or the examples are lost')
            if any(not x['x'] and not x['e'] and x['d'][0]==x['d'][1] for x in g): e.append(f'part {i}: an empty step')
        ks={x['key'] for x in s}
        if ('sig' in ks)!=bool(u['sw']) or ('ru' in ks)!=bool(u['ru']) or ('form' in ks)!=bool(u['f']): e.append('signal words, the formula or the comparison with Russian')
        T=[(x['key'],x['c']) for x in s if x['c'] and x['k']=='q']; seen=set()
        for k,c in T:
            a=c['a'][0].replace('*','') if c.get('a') else ''
            if c['y']=='c' and (len(set(c['o']))!=len(c['o']) or not 0<=c['k']<len(c['o'])): e.append(k+': options')
            if c.get('gt') and [w for w in a.split() if c['gt'].count(w)<a.split().count(w)]: e.append(k+': the answer can\'t be built from the words')
            if c.get('gt') and len(c['gt'])<=len(a.split()): e.append(k+': no extra word, nothing to choose')
            q=re.sub(r'\W+',' ',(c['f']+' '+(c['ru'] if not k.startswith('slip') else ' '.join(c['o']))).lower()).strip()
            if q in seen: e.append(k+': the same task twice')
            seen.add(q)
        for i in range(len(u['p'])):
            k=[x['key'] for x in s]; z=max(j for j,x in enumerate(s) if x['k']=='part' and x['i']==i)
            if f'p{i}q' not in k or k.index(f'p{i}q')!=z+1: e.append(f'part {i}: no check right after it'); continue
            full=s[z+1]['c'].get('full') or ''; see=[t for x in s if x['k']=='part' and x['i']==i for t in x['see']]
            if full and any(full in t for t in see): e.append(f'part {i}: the answer has just been on the screen: {full}')
        if any(not (p.get('q') or {}).get('x') for p in u['p']): e.append('a check without its own reason')
        k=[x['key'] for x in s if x['ch']==3]; want=[y for y in k if y.startswith('mean')]+[y for y in k if y.startswith('slip')]+[y for y in ('work','hint','solo') if y in k]
        if k!=want: e.append('«Практика»: first choose, then look how to think, then do it yourself: '+' '.join(k))
        if len(T)<9 or len(s)>38: e.append(f'{len(T)} tasks in {len(s)} steps')
        if e: out[u['id']]=e
    return out

async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce'); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(APP+'#u-1'); await pg.wait_for_selector('#lsGo')
        S=await pg.evaluate('ids=>Object.fromEntries(ids.map(i=>[i,window.__eguLesson(i)]))',[u['id'] for u in U]); e=parts(S)
        ok('152 topics: the same five parts, no part of the theory is lost, every task can be solved',len(S)==152 and not e,dict(list(e.items())[:6]))
        # the check after a part: the wrong answers are wrong for the answer check too, and the words make only one right answer
        W=await pg.evaluate("""S=>{const out=[],perm=(a,n)=>n?a.flatMap((x,i)=>perm(a.filter((_,j)=>j!==i),n-1).map(r=>[x,...r])):[[]],p=s=>s.replace(/\\*/g,'');
          for(const u in S)for(const s of S[u]){const c=s.c;if(!c||!/^p\\d+q$/.test(s.key)||!/___/.test(c.f))continue;const a=p(c.a[0]),g={id:'t',y:'g',f:c.f,a:c.a,full:c.full},ok=t=>window.__eguJudgeCard(g,t).ok;
            if(!ok(a))out.push(u+' '+s.key+': the answer is not accepted');
            (c.gt?[...new Set(perm(c.gt,a.split(/\\s+/).length).map(x=>x.join(' ')))]:c.o).forEach(t=>{if(t!==a&&t!=='—'&&t.replace(/['-]/g,'')!==a.replace(/['-]/g,'')&&ok(t))out.push(u+' '+s.key+': «'+t+'» is right too');});}return out}""",S); ok('the check after every part has one right answer',not W,W[:6])
        # the picture under the key sentence has sentences of its own: it neither repeats the key sentence nor gives away a check, a card or the model sentence of the topic
        G=await pg.evaluate('ids=>Object.fromEntries(ids.map(i=>[i,window.__eguPic(i)]))',[u['id'] for u in U]); nz=lambda s:' '.join(re.findall(r"[a-z0-9']+",s.replace('**','').lower())); rep={}
        for u in U:
            own=[nz(x['c'].get('full') or '') for x in S[u['id']] if x['c']]+[nz(c.get('full') or '') for c in await pg.evaluate('i=>window.__eguCards(i)',u['id'])]+[nz(p) for p in re.split(r'(?<=[.!?])\s',u['in']['en'])]
            for t in G[u['id']] or []:
                for w in re.split(r'(?<=[.!?])\s+|\s=\s',t):
                    w=nz(w)
                    if len(w.split())>=4 and (w in own or w in nz(u['k'])): rep.setdefault(u['id'],[]).append(w)
        ok('the picture of a rule has its own sentences',not rep,rep); ok('a picture in at least 140 topics',sum(bool(x) for x in G.values())>=140)
        n=sorted(len(s) for s in S.values()); print('     steps in a lesson: from',n[0],'to',n[-1],', usually',n[len(n)//2])

        # the start: what I will be able to say, one button, five parts. The line of five steps
        st=[t.strip() for t in await pg.eval_on_selector_all('.stp button','e=>e.map(x=>x.querySelector("span").textContent)')]; ok('five steps of a topic',st==['Урок','Карточки','Тест','Аудио','Речь'],st)
        ok('the start card: the model sentence, the time, five parts',UB['1']['in']['en'].replace('**','') in await pg.inner_text('#lesson') and 'минут' in await pg.inner_text('#lsGo') and len(await pg.query_selector_all('.lmap li'))==5)
        ok('one main button, on the first screen',(x:=await pg.evaluate(ONE))['main']==1 and x['b']<=1,x)

        # the lesson from the first step to the last: one main button, nothing wider than the phone, almost no scrolling
        tall={}; wide=[]; two=[]; low=[]
        for uid in LONG:
            await pg.evaluate("h=>{location.hash=h}",'#u-'+uid.lower()); await pg.wait_for_selector('#lsGo'); await pg.click('#lsGo'); r=0
            for i in range(60):
                await pg.wait_for_function("!document.body.classList.contains('kb')||document.querySelector('#lqIn')")   # the keyboard of the step before is still going away
                L=await pg.evaluate('window.__eguLs()'); x=await pg.evaluate(ONE); at=f"u-{uid} {L['key']}"
                if x['h']>1.02: tall[at]=round(x['h'],2)
                if x['w']>390: wide.append((at,x['w']))
                if x['main']>1: two.append(at)
                if x['b']>1.001: low.append(at)
                if L['key']=='sum': break
                if L['k']=='q': await ls_answer(pg,r%3!=1); r+=1
                await pg.click('#lsNx')
            ok(f'u-{uid}: the lesson ends with its result','Урок пройден' in await pg.inner_text('.ls-fin') and await pg.is_visible('.ls-fin .fin-r,.ls-fin svg'),await pg.inner_text('.ls-fin'))
            await pg.evaluate("location.hash='#home'"); await pg.wait_for_selector('.plan-home')
        ok('one main button a screen, always in sight',not two and not low,(two,low)); ok('nothing is wider than the phone',not wide,wide)
        ok('a step fits the screen or is a little longer',max(tall.values(),default=0)<1.2,tall)
        await pg.wait_for_timeout(500); ok('a finished lesson is marked',json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')"))['us']['1'].get('th',0)>0)

        # the place is kept, the tasks explain, the contents lead back
        await pg.evaluate("location.hash='#u-9'"); await pg.wait_for_selector('#lsGo'); await pg.click('#lsGo')
        for _ in range(9):   # the first check of a part goes wrong, the break comes after it
            L=await pg.evaluate('window.__eguLs()')
            if L['k']=='q': await ls_answer(pg,L['key']!='p0q')
            await pg.click('#lsNx')
        k=(await pg.evaluate('window.__eguLs()'))['key']; await pg.click('.fx-x'); await pg.wait_for_selector('#lsGo')
        ok('left in the middle: the card says «Продолжить» and shows the part',await pg.inner_text('#lsGo')=='Продолжить урок' and 'ты здесь' in await pg.inner_text('.lmap .c'))
        await pg.reload(); await pg.wait_for_selector('#lsGo'); await pg.click('#lsGo'); ok('and the lesson goes on from the same step',(await pg.evaluate('window.__eguLs()'))['key']==k)
        await pg.click('#lsMap'); await pg.wait_for_selector('#modalBody .lout'); ok('the contents: seen parts open, the rest wait',await pg.is_disabled('#modalBody [data-go] >> nth=-1') and not await pg.is_disabled('#modalBody [data-go] >> nth=0'))
        await pg.click('#modalBody [data-go="0"]'); ok('a part opens from the contents',(await pg.evaluate('window.__eguLs()'))['key']=='sit')
        await pg.click('#lsNx'); await ls_answer(pg,False); t=await pg.inner_text('.sheet'); ow=next(x for x in UB['9']['cq'][0]['ow'] if x)
        ok('a wrong choice: its own reason, once',ow.replace('**','')[:30] in t and t.count('Почему не')==0,t); await pg.click('#lsNx')
        await pg.click('#lqSkip'); ok('«Не знаю» shows the answer',await pg.is_visible('.opt.ok')); await pg.click('.fx-x'); await pg.wait_for_selector('#lsNew')
        await pg.click('#lsNew'); ok('«Начать с начала»',(await pg.evaluate('window.__eguLs()'))['i']==0)

        # a break in the middle: the result counts the answers before it, the check that went wrong still comes back
        ks=[s['key'] for s in S['9'] if s['k']=='q' and s['key']!='guess']; await pg.evaluate("location.hash='#home'"); await pg.wait_for_selector('.plan-home'); await pg.evaluate("location.hash='#u-9'"); await pg.wait_for_selector('#lsGo'); await pg.click('#lsGo'); seen=[]
        for i in range(70):
            await pg.wait_for_function("!document.body.classList.contains('kb')||document.querySelector('#lqIn')"); L=await pg.evaluate('window.__eguLs()'); seen.append(L['key'])
            if L['key']=='sum': break
            if L['key']=='p1q' and not any(x=='break' for x in seen): await pg.click('.fx-x'); await pg.wait_for_selector('#lsGo'); await pg.reload(); await pg.wait_for_selector('#lsGo'); await pg.click('#lsGo'); seen.append('break'); continue
            if L['k']=='q': await ls_answer(pg,L['key']!='p0q')
            await pg.click('#lsNx')
        t=await pg.inner_text('.ls-fin'); ok('after a break: all answers are counted and the wrong check comes back','break' in seen and 'r.p0q' in seen and f'верно {len(ks)-1} из {len(ks)}' in t,(t,len(ks),seen))
        m=json.loads(await pg.evaluate("(window.__eguFlush(),localStorage.getItem('egu5.progress.v1'))"))['m']['lsPos']; ok('a finished lesson leaves no place to return to',m.get('9:k')=='sum' and m.get('9:r')=={},m)

        # the next step is named and opens at once; every step is one card with one button
        await pg.evaluate("location.hash='#home'"); await pg.wait_for_selector('.plan-home'); await pg.evaluate("location.hash='#u-1'"); await pg.wait_for_selector('#lsNext'); ok('a read topic: «Дальше: карточки» and how long it takes',re.fullmatch(r'Дальше: карточки\s+около \d+ минут[аы]?',await pg.inner_text('#lsNext')) is not None,await pg.inner_text('#lsNext'))
        await pg.click('#lsNext'); await pg.wait_for_selector('.fc'); ok('the cards start at once',(await pg.evaluate('window.__eguCur()')) is not None); await pg.click('.fx-x')
        for t,w in (('cards','Начать'),('quiz','Начать тест'),('listen','Начать')):
            await step(pg,t,False); x=await pg.evaluate(ONE); ok(f'the step «{t}»: one card, one button',x['main']==1 and x['b']<=1 and await pg.inner_text('#stGo')==w,(x,await pg.inner_text('#stGo')))
        # the test of a topic asks other sentences than the cards that have just been answered
        await step(pg,'quiz'); q=[]
        for _ in range(12):
            await pg.wait_for_selector('#qdk,#qskip'); q.append((await pg.evaluate('window.__eguCur()'))['id']); await pg.click('#qdk,#qskip'); await pg.click('#qnext')
        await pg.evaluate('window.__eguFlush()'); us=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')"))['us']['1']
        ok('the test of a topic: second sentences of the cards and phrases to build, no sentence of a card itself',sum(i.startswith('w:') for i in q)>=8 and not [i for i in q if i in {c['id'] for c in UB['1']['c']}] and len(set(q))==12 and 'tw' not in us,(q,us))
        await ctx.close()

        # Safari with both its bars (390×664): the button that starts a topic is on the first screen; after an answer the verdict is seen, not only the button
        for page in ('index.html','kk.html'):
            ctx=await b.new_context(viewport={'width':390,'height':664},is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block'); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
            pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(SITE+page+'#units'); await pg.wait_for_selector('.us'); await pg.evaluate('document.fonts.ready'); low=[]; hid=[]
            for u in U:
                await pg.evaluate("h=>{const g=document.querySelector('#lsGo');if(g)g.remove();location.hash=h}",'#u-'+u['id'].lower()); await pg.wait_for_selector('#lsGo')
                d=await pg.evaluate("Math.round(document.querySelector('#lsGo').getBoundingClientRect().bottom-document.querySelector('#nav').getBoundingClientRect().top)")
                if d>0: low.append((u['id'],d))
            ok(f'{page}: «Начать урок» without scrolling in every topic, 390×664',not low,low)
            for uid in ('92','43','126'):
                await pg.evaluate("location.hash='#units'"); await pg.wait_for_selector('.us'); await pg.evaluate("h=>{location.hash=h}",'#u-'+uid); await pg.wait_for_selector('#lsGo'); await pg.click('#lsGo')
                for i in range(60):
                    L=await pg.evaluate('window.__eguLs()')
                    if L['key']=='sum': break
                    if L['k']=='q':
                        await pg.wait_for_function("!document.body.classList.contains('kb')||document.querySelector('#lqIn')"); await ls_answer(pg,i%2==0); await pg.wait_for_function("!document.body.classList.contains('kb')||document.querySelector('#lqIn')"); await pg.wait_for_timeout(40)
                        r=await pg.evaluate("(()=>{const v=document.querySelector('.res').getBoundingClientRect(),n=document.querySelector('#lsNx').getBoundingClientRect();return [Math.round(v.top),Math.round(v.bottom),Math.round(n.top),Math.round(n.bottom)]})()")
                        if r[0]<0 or r[1]>r[2]+1 or r[3]>664: hid.append((uid,L['key'],r))
                    await pg.click('#lsNx')
            ok(f'{page}: after an answer the verdict and «Дальше» are on the screen',not hid,hid[:6]); await ctx.close()

        # the rule page of every topic opens without an error; diagrams where they fit
        ctx=await b.new_context(viewport={'width':1280,'height':900},reduced_motion='reduce'); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        seed={'c':{},'ut':{u['id']:1 for u in U},'us':{u['id']:{'th':1} for u in U},'vb':{},'vts':0,'m':{'ts':1,'days':{}}}
        await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(seed))+")")
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+'#units'); await pg.wait_for_selector('.us'); lost=[]; dg=0
        for u in U:
            await pg.evaluate("h=>{location.hash=h}",'#u-'+u['id'].lower()); await pg.wait_for_selector('#rule'); x=await pg.evaluate("()=>({ac:document.querySelectorAll('.ac').length,p:document.querySelectorAll('.ac .tx>p').length,mx:document.querySelectorAll('.mx-i').length,ex:document.querySelectorAll('.ac .exs .ex').length,wl:document.querySelectorAll('.ac .wl-i,.ac .cmp.xs .ex').length,row:document.querySelectorAll('.ac .cmp-r').length,cmp:document.querySelectorAll('.ac .cmp').length,dg:document.querySelectorAll('.dgw').length})")
            dg+=bool(x['dg'])
            if x['ac']!=len(u['p']) or x['p']!=sum(len(q['d']) for q in u['p']) or x['mx']!=len(u['m']) or x['ex']!=sum(len(q['e']) for q in u['p']) or x['cmp']!=sum(1 for q in u['p'] if q['x']) or x['wl']+x['row']!=sum(len(q['x'])-1 for q in u['p'] if q['x']): lost.append((u['id'],x))
        ok('the rule page has every case, example, table and mistake',not lost,lost[:4]); ok('a picture of the rule on at least 140 pages',dg>=140,dg)
        await b.close()
    print('errors:',errs[:5]); sys.exit(1 if bad or errs else 0)
asyncio.run(main())
