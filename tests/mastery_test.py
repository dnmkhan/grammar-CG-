"""Mastery rule: учу → закреплено (90% on two days) → освоено (delayed check on other sentences) → later checks.
Includes the real case that started it: 88–94% correct answers for a week and not one unit «освоен»."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
U={u['id']:u for u in json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))}
T=(datetime.date.today()-datetime.date(1970,1,1)).days
fails=[]
def ok(n,c,info=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else info)
    if not c: fails.append(n)
def cards(uid,due=5,last=3): return {c['id']:[T+due,due+last,250,3,0,T-last,8.0,5.0] for c in U[uid]['c']}
def seed(us,c=None,m=None):
    s={'c':c or {},'ut':{k:1 for k in us},'us':us,'vb':{},'vts':0,'m':{'newPerDay':15,'planLen':25,'days':{},'ts':1,**(m or {})}}
    return "if(!sessionStorage.getItem('sd')){sessionStorage.setItem('sd','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(s))+");}"
async def page(b,errs,us,c=None,h='#home',m=None,theme='light'):
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme=theme); await ctx.add_init_script(seed(us,c,m))
    pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(APP+h); await pg.wait_for_function('window.__eguTwins&&window.__eguTwins()'); return ctx,pg
ms=lambda pg,i: pg.evaluate('i=>window.__eguMs(i)',i)
async def answer(pg,good):
    c=await pg.evaluate('window.__eguCur()')
    if await pg.query_selector('.opt:not([disabled])'):
        n=len(c['o']) if c.get('o') else await pg.eval_on_selector_all('.opt','e=>e.length'); await pg.click(f'.opt[data-o="{c["k"] if good else (c["k"]+1)%n}"]')
    elif await pg.query_selector('#qin'): await pg.fill('#qin',c['a'][0].replace('**','') if good else 'zz qq'); await pg.click('#qchk')
    else: await pg.click('#qskip')
    await pg.wait_for_selector('#qnext, #selfNo')
    if await pg.query_selector('#selfNo'): await pg.click('#selfNo')
    await pg.click('#qnext'); await pg.wait_for_timeout(40)
async def run_check(pg,uid,bad):
    """answers the whole check, `bad` mistakes in the tasks of the unit itself"""
    n=0
    while await pg.query_selector('.fc'):
        cur=await pg.evaluate("window.__eguQz()"); own=cur['u']==uid; good=not(own and bad>0)
        if own and bad>0: bad-=1
        await answer(pg,good); n+=1
        if n>20: break
    await pg.wait_for_selector('.ms-res'); return n
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        # old progress without the new log: real numbers of the learner
        us={'37':{'on':1,'sd':[[T-7,7,0],[T-6,16,3],[T-5,41,0],[T-4,16,2]]},'1':{'on':1,'sd':[[T-6,1,0],[T-5,12,1],[T-4,13,1]]},'33':{'on':1,'sd':[[T-6,26,5],[T-5,8,3],[T-4,3,0]]},'42':{'on':1,'sd':[[T-5,28,5],[T-4,18,5]]}}
        ctx,pg=await page(b,errs,us); r={i:await ms(pg,i) for i in us}
        ok('old progress: good units are consolidated, weak ones are not',[r[i]['level'] for i in ('37','1','33','42')]==[1,1,0,0],r)
        ok('old progress: the check is two weeks after the last session',r['37']['due']==T-4+14,r['37']); await ctx.close()
        # evidence rules
        ctx,pg=await page(b,errs,{'1':{'on':1}}); st=lambda g,w,n: pg.evaluate('([g,w,n])=>{for(let i=0;i<n;i++)window.__eguStat("1",g,w);}',[g,w,n])
        await st(3,1,30); r=await ms(pg,'1'); ok('thirty right answers in one day are not enough',r['level']==0 and r['ev']['days']==1,r); await ctx.close()
        ctx,pg=await page(b,errs,{'1':{'on':1,'md':[[T-1,8,7]]}}); await st(3,1,7); r=await ms(pg,'1')
        ok('two days, one slip in 15: consolidated, check in 14 days',r['level']==1 and r['due']==T+14,r)
        await st(1,1,1); ok('a later slip does not reset it',(await ms(pg,'1'))['level']==1); await st(1,1,6); ok('many mistakes do',(await ms(pg,'1'))['level']==0,await ms(pg,'1')); await ctx.close()
        ctx,pg=await page(b,errs,{'1':{'on':1,'md':[[T-1,5,5]]}}); await st(3,0,20); r=await ms(pg,'1'); ok('self-graded and repeated answers are no evidence',r['ev']['w']==5 and r['level']==0,r); await ctx.close()
        # a due check: plan → tasks → result
        S={'1':{'on':1,'md':[[T-16,10,10],[T-15,10,9.5]],'mc':{'c':1,'n':0,'d':T-1,'l':0}},'2':{'on':1,'md':[[T-2,5,4]]}}; C={**cards('1'),**cards('2')}
        async def check(bad,n0=0,shot=None):
            s=json.loads(json.dumps(S)); s['1']['mc']['n']=n0
            ctx,pg=await page(b,errs,s,C,'#plan'); t=await pg.inner_text('.pl-list'); ok(f'[{bad}] the check is in the plan and does not name the unit','Проверка через время' in t and 'Unit 1' not in t.split('Проверка через время')[1][:120],t)
            i=await pg.evaluate("[...document.querySelectorAll('.pl-s b')].findIndex(x=>x.textContent==='Проверка через время')"); await pg.click(f'[data-run="{i}"]'); await pg.wait_for_selector('.fc')
            front=await pg.inner_text('.fc'); ok(f'[{bad}] topic hidden','Unit' not in front,front)
            n=await run_check(pg,'1',bad); await pg.wait_for_timeout(400)
            if shot: await pg.screenshot(path=os.path.join(HERE,'shots',shot),full_page=True)
            r=await ms(pg,'1'); k=await pg.get_attribute('.ms-res','data-ms'); P=await pg.evaluate('JSON.parse(localStorage.getItem("egu5.progress.v1"))'); await ctx.close(); return r,k,P,n
        r,k,P,n=await check(1,0,'ms_pass.png'); ok('one slip: passed, mastered, next check in 5 weeks',k=='pass' and r['level']==2 and r['due']==T+35 and n>=10,[r,k,n])
        ok('a mistake on another sentence brings the card itself back',sum(1 for c in U['1']['c'] if P['c'][c['id']][0]==T)>=1 and not any(x.startswith('w:') for x in P['c']),P['c'])
        ok('the step is done',any(s.get('mc') and s['done'] for s in P['m']['plan']['steps']),P['m']['plan'])
        r,k,P,n=await check(0,1); ok('second pass: next check in 3 months',k=='pass' and r['level']==2 and r['due']==T+90,[r,k])
        r,k,P,n=await check(3); ok('three mistakes: almost, again in a week',k=='almost' and r['level']==1 and r['due']==T+7,[r,k])
        r,k,P,n=await check(6,2); ok('many mistakes: back to practice, evidence starts again',k=='back' and r['level']==0 and r['ev']['w']==0,[r,k])
        # content of a check
        ctx,pg=await page(b,errs,{'1':{'on':1,'tw':{}},'2':{'on':1}},C)
        q=await pg.evaluate("window.__eguMsCheck('1')"); own=[x for x in q if x['u']=='1']
        ok('8 tasks, mostly new sentences, at most 2 choices, others mixed in',len(own)==8 and sum(x['id'].startswith('w:') for x in own)>=7 and sum(x['y']=='c' for x in own)<=2 and len(q)>8,q)
        ok('every unit can be checked',not await pg.evaluate("ids=>ids.filter(i=>window.__eguMsCheck(i).filter(x=>x.u===i).length<6)",list(U)),''); await ctx.close()
        # started from the unit page
        ctx,pg=await page(b,errs,S,C,'#u-1'); ok('label on the unit page','пора проверить' in await pg.inner_text('#msBtn'),await pg.inner_text('#msBtn')); await pg.click('#msBtn'); await pg.wait_for_selector('#msGo'); await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(HERE,'shots','ms_info.png'))
        await pg.click('#msGo'); await pg.wait_for_selector('.fc'); await run_check(pg,'1',0); P=await pg.evaluate('JSON.parse(localStorage.getItem("egu5.progress.v1"))'); ok('check from the unit page works',(await ms(pg,'1'))['level']==2)
        await pg.goto(APP+'#stats'); await pg.wait_for_selector('.ms-row'); ok('progress page lists the next check','освоено' in await pg.inner_text('.ms-row')); await pg.locator('.ms-row').first.scroll_into_view_if_needed(); await pg.screenshot(path=os.path.join(HERE,'shots','ms_stats.png')); await ctx.close()
        ctx,pg=await page(b,errs,S,C,'#u-2',theme='dark'); await pg.click('#msBtn'); await pg.wait_for_selector('#msOk'); await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(HERE,'shots','ms_info_dark.png')); t=await pg.inner_text('.ms-st'); ok('what is missing is said in words','Осталось' in t and 'другой день' in t,t); await ctx.close()
        await b.close()
    print('errors',errs[:10]); sys.exit(1 if fails or errs else 0)
asyncio.run(main())
