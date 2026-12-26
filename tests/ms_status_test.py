"""One word and one colour for a topic's status on «Темы» (#units), in the topic header (#u-N) and on the map of «Прогресс» (#stats).
Before: «закреплено» was yellow in the list and light green on the map; «Пора проверить» was yellow for one level and green with ✓ for the other.
Now: закреплено = --okbg, освоено = solid --ok everywhere; «пора проверить» is a cobalt tail after the level, never a level of its own."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
fails=[]
def ok(n,c,info=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else info)
    if not c: fails.append(n)
GOOD=[[T-16,10,10],[T-4,10,9.5]]
# unit → (level, ready)
STATES={'3':({'md':GOOD,'mc':{'c':1,'n':0,'d':T+11,'l':0}},1,False),'8':({'md':GOOD,'mc':{'c':1,'n':0,'d':T-1,'l':0}},1,True),
        '27':({'md':GOOD,'mc':{'c':1,'n':2,'d':T-1,'l':1}},2,True),'5':({'md':GOOD,'mc':{'c':1,'n':3,'d':T+45,'l':1}},2,False)}
CARDS={c['id']:[T+5,30,250,4,0,T-3,30.,5.2] for u in json.load(open(os.path.join(os.path.dirname(HERE),'data','units.json'),encoding='utf-8')) if u['id'] in STATES for c in u['c']}
def seed():
    P={'c':CARDS,'ut':{k:1 for k in STATES},'us':{k:{'on':1,'th':1,**v[0]} for k,v in STATES.items()},'vb':{},'vts':0,'m':{'newPerDay':15,'planLen':15,'days':{},'ts':1}}
    return "localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(P))+")"
LIST="""id=>{document.querySelectorAll('#app details').forEach(d=>d.open=true);const a=document.querySelector('a.urow[href="#u-'+id+'"]'),c=a&&a.querySelector('.ms');
  return c?ST(c):null}"""
HEAD="""()=>ST(document.querySelector('#msBtn'))"""
# the chip: words (« · » is drawn as a thin divider by 41-separators), background, the cobalt tail
ST_JS="""window.ST=c=>{const d=c.querySelector('.ms-due');return {t:c.textContent.replace(/\\s+/g,' ').trim(),bg:getComputedStyle(c).backgroundColor,d:d?d.textContent:'',sep:!!c.querySelector('.sep')}}"""
MAP="""id=>{const c=[...document.querySelectorAll('.bm-g span')].find(s=>s.textContent===id);return {bg:getComputedStyle(c).backgroundColor,leg:document.querySelector('.bmap .st-leg').textContent}}"""
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        for th in ('light','dark'):
            ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme=th); await ctx.add_init_script("if(!sessionStorage.getItem('sd')){sessionStorage.setItem('sd','1');"+seed()+"}"); await ctx.add_init_script(ST_JS)
            pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(APP+'#home'); await pg.wait_for_function('window.__eguTwins&&window.__eguTwins()')
            lv={u:await pg.evaluate('i=>{const m=window.__eguMs(i);return [m.level,!!m.ready]}',u) for u in STATES}
            ok(f'[{th}] the four states are set up',all(lv[u]==[v[1],v[2]] for u,v in STATES.items()),lv)
            await pg.evaluate("location.hash='#units'"); await pg.wait_for_selector('.urow'); await pg.wait_for_timeout(150); L={u:await pg.evaluate(LIST,u) for u in STATES}
            H={}
            for u in STATES: await pg.evaluate("h=>{location.hash=h}",'#u-'+u); await pg.wait_for_selector('#msBtn'); await pg.wait_for_timeout(80); H[u]=await pg.evaluate(HEAD)
            if th=='dark': await pg.screenshot(path=os.path.join(HERE,'shots','ms_status_head_dark.png'))
            await pg.evaluate("location.hash='#stats'")
            await pg.wait_for_selector('.bmap')
            if th=='dark': await pg.screenshot(path=os.path.join(HERE,'shots','ms_status_map_dark.png'))
            M={u:await pg.evaluate(MAP,u) for u in STATES}
            for u,(_,l,r) in STATES.items():
                ok(f'[{th}] Unit {u}: list chip, header and map cell share one colour',L[u] and L[u]['bg']==H[u]['bg']==M[u]['bg'],(L[u],H[u],M[u]))
                ok(f'[{th}] Unit {u}: one word in the list and in the header',L[u] and H[u]['t'].lower().replace('✓ ','').startswith(L[u]['t'].split(' ')[0]),(L[u],H[u]))
                ok(f'[{th}] Unit {u}: «пора проверить» only as a tail after a divider, no ✓ with it',((L[u]['d']==H[u]['d']=='пора проверить' and L[u]['sep'] and H[u]['sep'] and '✓' not in H[u]['t']) if r else ('пора' not in L[u]['t']+H[u]['t'])),(L[u],H[u]))
            ok(f'[{th}] the two «пора проверить» states have different words',L['8']['t']=='закреплено пора проверить' and L['27']['t']=='освоено пора проверить',(L['8'],L['27']))
            ok(f'[{th}] закреплено and освоено look different',L['3']['bg']!=L['5']['bg'] and L['8']['bg']==L['3']['bg'] and L['27']['bg']==L['5']['bg'])
            ok(f'[{th}] the map says «учу», not «в работе»','в работе' not in M['3']['leg'])
            await ctx.close()
        await b.close()
    print('errors',errs[:10]); sys.exit(1 if fails or errs else 0)
asyncio.run(main())
