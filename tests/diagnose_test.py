"""Mistakes are explained without AI (03b-diagnose.js), a named mistake is never offered as «your answer is right too», the Russian keyboard layout,
irregular verbs, a strong choice card asks for the word itself, one main button of a topic by its state."""
import asyncio, json, os, re, sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
SH=os.path.join(HERE,'shots','diagnose')+'/'; os.makedirs(SH,exist_ok=True)
bad=[]
def ok(c,name,x=''):
    print('ok  ' if c else 'FAIL',name,'' if c else x)
    if not c: bad.append(name)
# type, task, accepted answers, the learner's answer, the expected kind (None = nothing to say)
T=[('t','',["I agree with you."],'I am agree with you.','be-base'),('t','',["She can swim well."],'She can to swim well.','modal-to'),('t','',["He didn't go to work."],"He didn't went to work.",'did-v2'),
 ('t','',["Does she work here?"],'Does she works here?','does-s'),('t','',["I have never seen it."],'I have never saw it.','have-v2'),('t','',["This test is easier."],'This test is more easier.','more-er'),
 ('t','',["I'll call you when I get home."],"I'll call you when I will get home.",'if-will'),('t','',["Let's meet on Monday."],"Let's meet in Monday.",'day-prep'),('t','',["I've lived here for three years."],"I've lived here since three years.",'since-dur'),
 ('t','',["I've lived here since 2020."],"I've lived here for 2020.",'for-point'),('t','',["It depends on you."],'It depends from you.','depend'),('t','',["He told me the truth."],'He said me the truth.','say-me'),
 ('t','',["I listen to music."],'I listen music.','listen'),('t','',["I don't know anything."],"I don't know nothing.",'double-neg'),('t','',["She is a doctor."],'She a doctor.','no-be'),('t','',["She is a doctor."],'She is doctor.','no-art'),
 ('t','',["It is cold today."],'Is cold today.','no-subj'),('t','',["Where do you live?"],'Where you live?','no-do'),('t','',["I saw him yesterday."],'I have seen him yesterday.','t:pp>past'),('t','',["He drank some water."],'He drinked some water.','irreg'),
 ('t','',["Do you know where the clinic is?"],'Do you know where is the clinic?','order'),('t','',["You should have gone."],'You should went.','modal-v2'),('g','She ___ (work) in a clinic.',['works'],'work','agr'),('g','I was ___ (bore) at the lecture.',['bored'],'boring','ed-ing'),
 # correct English that only looks like a mistake
 ('t','',["I have to go."],'I had to go home early.',None),('t','',["He used to smoke."],'He ought to stop it.',None),('t','',["Don't be late."],"Please don't be late today.",None),('t','',["I didn't know him. I had never met him."],"I didn't know him. I had never met him before.",None),
 ('t','',["She got married in 2010."],'She got married in 2010 I think.',None),('t','',["I need more water."],'I need more water please.',None),('t','',["Who is most interested?"],'Who is the most honest person?',None),('t','',["The people who live here are kind."],'The people that live here are nice.',None)]
async def fresh(b,seed=None,**kw):
    ctx=await b.new_context(viewport={'width':390,'height':844},**kw)
    if seed: await ctx.add_init_script("""(s=>{const k='egu5.progress.v1';if(localStorage.getItem(k))return;const t=Math.floor(Date.now()/864e5),P={ut:{},vb:{},vts:0,c:{}};for(const [id,g,reps,S] of s.c)P.c[id]=[t-g,5,250,reps,0,t-5-g,S,5];
      P.us=s.us||Object.fromEntries(Array.from({length:145},(_,i)=>[String(i+1),{on:1}]));P.m=Object.assign({newPerDay:0,ts:1,tw:false,sayAns:false,days:{}},s.m||{});localStorage.setItem(k,JSON.stringify(P));})("""+json.dumps(seed)+")")
    pg=await ctx.new_page(); pg.errs=[]; pg.on('pageerror',lambda e:pg.errs.append(str(e))); await pg.goto(APP+'#home'); await pg.wait_for_selector('.plan-home'); return pg
prog=lambda pg:pg.evaluate("window.__eguFlush&&window.__eguFlush(),JSON.parse(localStorage.getItem('egu5.progress.v1'))")
async def review(pg):
    await pg.evaluate("location.hash='#review'"); await pg.wait_for_selector('main .btn')
    if not await pg.query_selector('.fc'): await pg.evaluate("(document.querySelector('#app [data-primary]')||document.querySelector('#app .btn.pri')).click()")
    await pg.wait_for_selector('.fc')
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']); pg=await fresh(b)
        for y,f,a,v,k in T:
            r=await pg.evaluate("([y,f,a,v])=>__eguWhy({y,f,a},v)",[y,f,a,v]); ok((r or {}).get('k')==k,f'{v!r} → {k}',r)
        J=lambda y,a,v:pg.evaluate("([y,a,v])=>__eguJudgeCard({y,f:'',a},v)",[y,a,v])
        r=await J('t',['I agree with you.'],'I am agree with you.'); ok(not r['ok'] and not r['mid'],'a named mistake is a mistake, not «almost»',r)
        r=await J('t',["I'm so glad to see you."],"I'm very glad to see you."); ok(r['mid'],'another wording is still compared by the learner',r)
        for a,v,good in (("I'll call you when I arrive.","When I arrive, I'll call you.",1),("If it rains, we'll stay at home.","We'll stay at home if it rains.",1),("I'll go even if it rains.","Even if it rains, I'll go.",1),("I was tired, so I went to bed.","So I went to bed, I was tired.",0),("I'll call you when I arrive.","When I'll call you, I arrive.",0)):
            r=await J('t',[a],v); ok(r['ok']==bool(good),f'order of clauses: {v}',r)
        # on all pairs of the units: the reason never tells the right word, and accepted answers have no «mistake»
        R=await pg.evaluate("""async()=>{const U=await(await fetch('data/units.json')).json(),W=s=>new Set((String(s).toLowerCase().match(/[a-z']+/g)||[])),out={n:0,hit:0,leak:[],wrong:[]};
          const one=(c,v)=>{out.n++;const d=__eguWhy(c,v);if(!d)return;out.hit++;const g=W(v+' '+c.f),r=new Set(c.a.flatMap(a=>[...W(a)]).filter(w=>!g.has(w)));for(const w of W((d.t.match(/\\*\\*.+?\\*\\*/g)||[]).join(' ')))if(r.has(w)&&!['ing','to','ed','er','est','s','ly','have'].includes(w))out.leak.push([d.k,w,v,c.a[0]]);};
          for(const u of U)for(const c of u.c){if(c.y==='e')one(c,c.f);if('get'.includes(c.y)){for(const w of c.w||[])if(Array.isArray(w))one(c,w[0]);for(const a of c.a)if(__eguWhy(c,a))out.wrong.push([c.id,a]);}}return out}""")
        pairs={'much':'many','many':'much','little':'few','few':'little','some':'any','any':'some'}
        L=[x for x in R['leak'] if x[0] not in('pair','explain')]
        print('   pairs',R['n'],'explained',R['hit'],'told the answer',len(L),L[:6]); ok(R['hit']>=R['n']*.5,'at least half of the known mistakes are explained'); ok(not R['wrong'],'accepted answers are clean',R['wrong'][:4]); ok(len(L)<=R['n']*.004,'the reason does not tell the answer',L[:12])
        cards=[c for u in ('5','6') for c in await pg.evaluate("u=>__eguCards(u)",u)]
        U=json.load(open(os.path.join(HERE,'..','data','units.json'),encoding='utf-8')); C={c['id']:c for u in U for c in u['c']}
        # --- the hint before the second try, then the answer; the mistake is not counted as right by Enter
        t=next(c for c in C.values() if c['y']=='t' and re.search(r"\bdidn't \w+",c['a'][0]) and len(c['a'][0])<60); wrong=re.sub(r"didn't (\w+)","didn't to $1",t['a'][0]).replace('$1',re.search(r"didn't (\w+)",t['a'][0])[1])
        pg=await fresh(b,{'c':[[t['id'],1,2,5]]}); await review(pg); await pg.fill('#inp',wrong); await pg.press('#inp','Enter'); await pg.wait_for_selector('.fixh'); h=await pg.inner_text('.fixh')
        ok(t['a'][0] not in h,'the reason first, the answer later',h); await pg.screenshot(path=SH+'hint.png')
        await pg.fill('#inp',t['a'][0]); await pg.press('#inp','Enter'); await pg.wait_for_selector('.res'); ok('со второй попытки' in await pg.inner_text('.res'),'mended by himself'); errs+=pg.errs; await pg.context.close()
        # --- Russian layout: letters of the same keys; Russian words are not graded
        g=next(c for c in C.values() if c['y']=='g' and re.fullmatch('[a-z]{4,8}',c['a'][0]) and not c['f'].count('___')>1); inv=dict(zip("qwertyuiop[]asdfghjkl;'zxcvbnm,.",'йцукенгшщзхъфывапролджэячсмитьбю'))
        pg=await fresh(b,{'c':[[g['id'],1,2,5]]}); await review(pg); await pg.click('#inp')
        await pg.evaluate("w=>{for(const ch of w)document.execCommand('insertText',false,ch)}",''.join(inv[x] for x in g['a'][0])); ok(await pg.input_value('#inp')==g['a'][0],'the Russian layout types English letters',await pg.input_value('#inp')); ok('раскладка' in await pg.inner_text('#toast'),'and says so')
        await pg.fill('#inp','привет'); await pg.press('#inp','Enter'); await pg.wait_for_timeout(150); ok(await pg.query_selector('#inp') and not await pg.query_selector('.res'),'a Russian word is not graded')
        await pg.fill('#inp','не знаю'); await pg.press('#inp','Enter'); await pg.wait_for_timeout(150); ok(await pg.query_selector('.res,.fixh'),'«не знаю» still works'); errs+=pg.errs; await pg.context.close()
        # --- an irregular verb: three forms and the verb is due in «Глаголы»
        V={v['v1']:v for v in json.load(open(os.path.join(HERE,'..','data','verbs.json'),encoding='utf-8'))}
        v,c=next((v,c) for c in C.values() if c['y']=='g' and c['f'].count('___')==1 for v in V.values() if v['v1'] not in('be','have','do') and c['a'][0]==v['v2'] and v['v2']!=v['v1'] and '('+v['v1']+')' in c['f'])
        pg=await fresh(b,{'c':[[c['id'],1,2,5]]}); await review(pg); await pg.fill('#inp',v['v1']); await pg.press('#inp','Enter'); await pg.wait_for_selector('.fixh,.res')
        if await pg.query_selector('.fixh'): ok(v['v2'] not in (await pg.inner_text('.fixh')).split(),'no forms before the second try'); await pg.press('#inp','Enter')
        await pg.wait_for_selector('.res'); ok(v['v3'] in await pg.inner_text('.irr'),'the three forms after the answer'); await pg.screenshot(path=SH+'irregular.png')
        await pg.click('[data-g="1"]'); await pg.wait_for_timeout(500); s=(await prog(pg))['vb'].get(v['v1']); ok(s and s[1]==1 and s[2]==0,'the verb goes to the drill',s); errs+=pg.errs; await pg.context.close()
        # --- a well remembered choice card asks for the word; the options are one tap away; an unlisted word is not graded
        c=next(c for c in C.values() if c['y']=='c' and c['f'].count('___')==1 and re.fullmatch('[a-z]{3,9}',c['o'][c['k']]) and all(re.fullmatch('[a-z ]{2,14}',o) for o in c['o']))
        pg=await fresh(b,{'c':[[c['id'],1,2,5]]}); await review(pg); ok(await pg.query_selector('.opt'),'a young card shows the options'); await pg.context.close()
        pg=await fresh(b,{'c':[[c['id'],1,4,20]]}); await review(pg); ok(await pg.query_selector('#inp') and not await pg.query_selector('.opt'),'a strong card asks to write'); ok(await pg.evaluate("[...document.querySelectorAll('.fc button')].every(b=>b.scrollWidth<=b.clientWidth+1)"),'no button is squeezed'); await pg.screenshot(path=SH+'strong.png')
        await pg.fill('#inp','zebra'); await pg.press('#inp','Enter'); await pg.wait_for_selector('.opt'); ok(not await pg.query_selector('.res'),'an unlisted word opens the options, no grade'); await pg.context.close()
        pg=await fresh(b,{'c':[[c['id'],1,4,20]]}); await review(pg); await pg.fill('#inp',c['o'][c['k']]); await pg.press('#inp','Enter'); await pg.wait_for_selector('.res.ok'); ok(True,'the right word is right'); errs+=pg.errs; await pg.context.close()
        # --- habits: the same kind of mistake in different cards is counted, shown and trained
        gs=[c for c in C.values() if c['y']=='t' and re.search(r"\bdidn't \w+",c['a'][0]) and len(c['a'][0])<70][:3]
        pg=await fresh(b,{'c':[[c['id'],1,2,5] for c in gs],'us':{**{str(i):{'on':1} for i in range(1,146)},'1':{'on':1,'e':{'ca':30,'cw':3}}}}); await review(pg); todo={c['f'] for c in gs}
        while todo:
            cur=await pg.evaluate("__eguCur()")
            if cur['f'] not in todo:
                await pg.click('#sdk,#flip'); await pg.wait_for_selector('.flipped'); await pg.click('.fc [data-primary]'); await pg.wait_for_timeout(120); continue
            w=re.sub(r"didn't (\w+)",r"didn't to \1",cur['a'][0]); await pg.fill('#inp',w); await pg.press('#inp','Enter'); await pg.wait_for_selector('.fixh'); await pg.click('#flip'); await pg.wait_for_selector('.res'); await pg.click('[data-g="1"]'); await pg.wait_for_timeout(150); todo.discard(cur['f'])
        await pg.wait_for_timeout(500); dk=(await prog(pg))['m'].get('dk'); ok(dk and dk.get('aux',[0])[0]==3 and len(dk['aux'][2])==3,'habits are counted',dk)
        await pg.evaluate("location.hash='#weak'"); await pg.wait_for_selector('[data-dk]')
        await pg.screenshot(path=SH+'habits.png',full_page=True); await pg.click('[data-dk]'); await pg.wait_for_selector('.fc'); ok(True,'and trained from «Слабые места»')
        errs+=pg.errs; await pg.context.close()
        # --- one main button of a topic by what it needs now
        day=await b.new_page(); d=await day.evaluate("Math.floor(Date.now()/864e5)"); await day.close()
        for us,k,txt in (({}, None,'Пройти урок'),({'th':1,'on':1},'cards','К карточкам'),({'th':1,'on':1,'md':[[d-20,8,8],[d-19,8,8]],'mc':{'c':1,'n':0,'d':d-1,'l':0}},'check','Проверить')):
            pg=await fresh(b,{'c':[],'us':{'5':us}}); await pg.evaluate("location.hash='#u-5'"); await pg.wait_for_selector('.lsn [data-primary]')
            n=await pg.eval_on_selector_all('.lsn [data-primary]','e=>e.map(x=>x.textContent)'); ok(len(n)==1 and txt in n[0],f'main button: {txt}',n)
            if k: await pg.screenshot(path=SH+f'topic-{k}.png'); await pg.click('#lsNext'); await pg.wait_for_selector('.fc'); h=await pg.evaluate('location.hash'); ok((h=='#test')==(k=='check'),'it opens the right thing',h)
            errs+=pg.errs; await pg.context.close()
        await b.close()
    print('errors',errs)
    if bad or errs: print('FAILED',bad); sys.exit(1)
    print('DIAGNOSE OK')
asyncio.run(main())
