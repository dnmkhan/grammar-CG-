"""«Близнецы»: a repeated card comes back with another sentence for the same rule.
1) data: data/twins.json is in step with content/twins.txt; every answer is accepted and the typical mistake is not
   (by the real judge() of the app); 2) behaviour: first meeting = original, repetition = twin, then the original again;
   the schedule, statistics and mistakes stay with the card; undo, the switch in settings and the result list work."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE); sys.path.insert(0,os.path.join(ROOT,'tools'))
from common import CHROME, APP
import twins_parse
from playwright.async_api import async_playwright
TW=json.load(open(os.path.join(ROOT,'data','twins.json'),encoding='utf-8'))
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8')); CARD={c['id']:c for u in U for c in u['c']}
T=(datetime.date.today()-datetime.date(1970,1,1)).days
fails=[]
def ok(n,c,info=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else info)
    if not c: fails.append(n)
JUDGE=r"""()=>{const bad=[];for(const [id,L] of Object.entries(window.__eguTwins()))L.forEach((t,i)=>{
  if(t.y==='c'){t.o.forEach((o,k)=>{if(k!==t.k&&window.__eguJudgeCard({y:'g',f:t.f,a:[t.o[t.k]],full:t.full},o).ok)bad.push(id+': wrong option accepted «'+o+'»');});return;}
  for(const a of t.a){const r=window.__eguJudgeCard(t,a);if(!r.ok)bad.push(id+': listed answer not accepted «'+a+'»');}
  if(t.y==='e'&&window.__eguJudgeCard(t,t.f.replace(/\s*\([^)]*[А-Яа-яЁё][^)]*\)\s*$/,'')).ok)bad.push(id+': the wrong sentence itself is accepted');
  if(t.y==='g'){const m=/\(([^()/]+)\)/.exec(t.f);if(m&&!t.a.some(a=>a.toLowerCase()===m[1].trim().toLowerCase())&&window.__eguJudgeCard(t,m[1]).ok)bad.push(id+': the bare verb is accepted');}
 });return bad;}"""
def seed(ids,extra=None,m=None):
    s={'c':{i:[T,3,250,2,0,T-3,3.0,5.0] for i in ids},'ut':{'1':1},'us':{'1':{'on':0,**(extra or {})}},'vb':{},'vts':0,'m':{'newPerDay':0,'days':{},'ts':1,**(m or {})}}
    return "if(!sessionStorage.getItem('sd')){sessionStorage.setItem('sd','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(s))+");}"
async def page(b,errs,*a,start=True,**k):
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); await ctx.add_init_script(seed(*a,**k))
    pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(APP+'#review'); await pg.wait_for_function('window.__eguTwins&&window.__eguTwins()')
    await pg.click('#go'); await pg.wait_for_selector('.fc'); return ctx,pg
async def answer(pg,good=True):
    c=await pg.evaluate('window.__eguCur()')
    if await pg.query_selector('.opt'):
        n=await pg.eval_on_selector_all('.opt','e=>e.length'); await pg.click(f'.opt[data-o="{c["k"] if good else (c["k"]+1)%n}"]')
    else:
        await pg.fill('#inp',c['a'][0] if good else 'zz qq'); await pg.press('#inp','Enter'); await pg.wait_for_timeout(80)
        if not await pg.query_selector('.fc.flipped'): await pg.press('#inp','Enter')
    await pg.wait_for_selector('.fc.flipped'); return c
P='JSON.parse(localStorage.getItem("egu5.progress.v1"))'
cur=lambda pg: pg.evaluate('window.__eguCur().f')
async def main():
    errs=[]
    ok('data/twins.json is in step with content/twins.txt',twins_parse.parse()==TW,'run python3 tools/twins_parse.py')
    ok('types match the cards',all(t['y']==CARD[i]['y'] for i,L in TW.items() for t in L))
    allf=[t['f'] for L in TW.values() for t in L]; ok('no sentence is used twice',len(allf)==len(set(allf)),[x for x in allf if allf.count(x)>1][:5])
    ids=['dd16003c','e614a0fb','f9959897','801e73a2']          # gap, choice, translation, find the error
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx,pg=await page(b,errs,ids); bad=await pg.evaluate(JUDGE); ok('judge agrees with every twin',not bad,'\n'.join(bad[:40]))
        for k in range(4):
            tag=await pg.inner_text('.fc .tg'); c=await answer(pg); ok(f'card {k+1} is a twin',any(c['f']==TW[i][0]['f'] for i in ids) and tag.lower()=='новое предложение',[c['f'],tag])
            if k==0:
                await pg.screenshot(path=os.path.join(HERE,'shots','twin_back.png')); txt=await pg.inner_text('.fc'); i0=[i for i in ids if TW[i][0]['f']==c['f']][0]; ok('explanation is about the new sentence',TW[i0][0]['x'][:15] in txt,txt)
            await pg.click('[data-primary]'); await pg.wait_for_timeout(80)
            if k==0:
                await pg.click('#sUndo'); ok('undo returns the same sentence',await cur(pg)==c['f']); await pg.click('[data-primary]'); await pg.wait_for_timeout(80)
        await pg.wait_for_selector('.done'); await pg.wait_for_timeout(400); S=await pg.evaluate(P)
        ok('the schedule moves on under the same card ids',all(S['c'][i][5]==T and S['c'][i][0]>T for i in ids) and len(S['c'])==4,S['c'])
        ok('the shown sentence is remembered',S['us']['1'].get('tw')=={i:1 for i in ids},S['us']['1']); await ctx.close()
        ctx,pg=await page(b,errs,['dd16003c'],{'tw':{'dd16003c':1}})
        ok('then the original comes back',await cur(pg)==CARD['dd16003c']['f']); await ctx.close()
        # a mistake: the same twin returns in the session, the result shows the twin
        ctx,pg=await page(b,errs,['dd16003c'])
        c=await answer(pg,False); await pg.click('[data-primary]'); await pg.wait_for_timeout(100); c2=await answer(pg); ok('after a mistake the same sentence returns',c2['f']==c['f']==TW['dd16003c'][0]['f'],[c['f'],c2['f']])
        await pg.click('[data-primary]'); await pg.wait_for_selector('.done'); txt=await pg.inner_text('#app'); ok('result list and «Скажи правильно» show the twin','climbing' in txt and 'The bus' not in txt,txt[:600])
        await pg.wait_for_timeout(400); S=await pg.evaluate(P); ok('the mistake is logged for the card',S['m']['mx'][0][0]=='dd16003c',S['m'].get('mx')); await ctx.close()
        # switched off in settings
        ctx,pg=await page(b,errs,['dd16003c'],m={'tw':False})
        ok('switched off: the original',await cur(pg)==CARD['dd16003c']['f'])
        await pg.goto(APP+'#prefs'); await pg.wait_for_selector('#pTw'); ok('the switch is in settings',not await pg.is_checked('#pTw')); await ctx.close()
        await b.close()
    print('errors',errs[:10]); sys.exit(1 if fails or errs else 0)
asyncio.run(main())
