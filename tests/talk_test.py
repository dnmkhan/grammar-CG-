"""«Разговор»: the task for the Claude app, the pasted report, own mistakes as cards (mend ↔ say from Russian).
Checks: the prompt holds the learner's units and mistakes and stays short; messy reports are read; nothing is counted twice;
a card comes tomorrow, can be removed and put back; a mistake of an unknown unit does not mark that unit as started."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
SHOT=os.environ.get('TALK_SHOTS')
T=(datetime.date.today()-datetime.date(1970,1,1)).days; NOW=T*864e5
SEED={'c':{},'ut':{'5':NOW,'7':NOW-9e7,'12':NOW-8e7},'us':{'5':{'on':1,'e':{'ca':10,'cw':4},'r':'1010110101'},'7':{'on':1},'12':{'on':1}},'vb':{},'vts':0,
 'm':{'newPerDay':15,'days':{},'ts':1,'lastUnit':'7','gl':[{'w':'to look after','tr':'ухаживать','b':0,'due':T,'ts':1}],
  'wj':[{'ts':NOW,'u':'12','w':'for 2019','r':'since 2019','why':'x'}]}}
REPORT='''Конечно, вот отчёт:

**REPORT**
**GOOD:** Ты уверенно рассказал о своём дне.
USED: 5=good; 7=partly

**ERROR 1:** "Yesterday I go to the hospital."
**RIGHT:** "Yesterday I went to the hospital."
**WHY:** Yesterday — прошлое, нужен past simple.
**RU:** Вчера я ходил в больницу.
**UNIT:** 5

- ERROR: I am agree with my teacher
- RIGHT: I agree with my teacher.
- WHY: Agree — это глагол, am не нужен.
- RU: Я согласен со своим преподавателем.
- UNIT: -

ERROR: He have a exam tomorrow.
RIGHT: He has an exam tomorrow.
WHY: He → has; перед гласным звуком an.
RU: У него завтра экзамен.
UNIT: 72

ERROR: i like tea
RIGHT: I like tea.
WHY: заглавная
UNIT: 2

WORD: to be on call — дежурить
WORD: blood pressure – давление
END'''
seed="if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(SEED))+");}"
PATCH="""{const a=JSON.parse(sessionStorage.getItem('patch')||'null');if(a){sessionStorage.removeItem('patch');const [id,t,r]=a,p=JSON.parse(localStorage.getItem('egu5.progress.v1'));
for(const k in p.c)if(k!==id)delete p.c[k];p.c[id]=[t,r,250,r,0,t-1];localStorage.setItem('egu5.progress.v1',JSON.stringify(p));}}"""
fails=[]
def ok(c,m):
    print(('ok   ' if c else 'FAIL ')+m)
    if not c: fails.append(m)
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme=os.environ.get('SCHEME','light'))
        await ctx.grant_permissions(['clipboard-read','clipboard-write'])
        await ctx.add_init_script(seed); await ctx.add_init_script(PATCH); await ctx.route('https://claude.ai/**',lambda r:r.fulfill(body='claude'))
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        prog=lambda: pg.evaluate("()=>JSON.parse(localStorage.getItem('egu5.progress.v1'))")
        async def shot(n):
            if SHOT: await pg.wait_for_timeout(250); await pg.screenshot(path=f'{SHOT}/{n}.png',full_page=True)
        await pg.goto(APP+'#speak'); await pg.wait_for_selector('.sp-way'); await shot('home')
        await pg.click('.sp-way a[href="#talk"]'); await pg.wait_for_selector('#tkGo'); await shot('1')
        ok(await pg.eval_on_selector_all('.tk-u.on','e=>e.map(x=>x.dataset.tku).join()')=='7,5','current and weak unit are chosen')
        await pg.click('[data-tkt="pat"]')
        async with ctx.expect_page() as np: await pg.click('#tkGo')
        pop=await np.value; ok(pop.url.startswith('https://claude.ai/new'),'Claude opens'); await pop.close(); await pg.bring_to_front()
        t=await pg.evaluate('navigator.clipboard.readText()')
        ok(all(x in t for x in ('unit 7','unit 5','since 2019','to look after','my patient','REPORT')),'the copied task holds units, mistakes, words, role, form')
        ok(len(t)<5200,f'the task is short enough: {len(t)}')
        await pg.wait_for_selector('.tk-steps'); await shot('2')
        await pg.reload(); await pg.wait_for_selector('.tk-steps'); ok(True,'the started talk survives a reload')
        await pg.fill('#tkTxt','Hello! Nice to meet you'); ok(not await pg.is_visible('#tkErr'),'no empty error line'); await pg.click('#tkAdd'); ok(await pg.is_visible('#tkErr'),'a text that is no report is refused kindly')
        await pg.fill('#tkTxt',REPORT); await pg.click('#tkAdd'); await pg.wait_for_selector('.tk-errs'); await shot('3')
        ok(await pg.eval_on_selector_all('.my-r','e=>e.length')==3,'3 mistakes (the capital letter is not one)')
        ok(await pg.eval_on_selector_all('.my-b.on','e=>e.length')==3,'all are cards')
        await pg.wait_for_timeout(500); s=await prog()
        my=[(u,m) for u,x in s['us'].items() for m in x.get('my',[])]
        ok(sorted(u for u,_ in my)==['5','7','72'],'cards live in their units, no unit → the unit of the talk')
        ok(all(s['c'][m['id']][0]==T+1 for _,m in my),'first review tomorrow')
        ok(not s['us']['72'].get('on') and not s['us']['72'].get('e'),'a unit not studied yet stays new')
        ok(s['us']['5']['e'].get('sa')==2 and s['us']['5']['e'].get('sw')==1,'speech statistics of unit 5')
        ok(len(s['m']['wj'])==4 and len(s['m']['tk'])==1,'journal and the list of talks')
        await pg.click('#tkSay'); ok(await pg.eval_on_selector_all('.sayr-i','e=>e.length')==3,'«Скажи правильно» with the corrected sentences')
        await pg.click('[data-srself="0"]'); ok(await pg.is_visible('.sayr-i.done'),'a sentence can be marked as said')
        await pg.click('.my-b.on >> nth=0'); ok(await pg.eval_on_selector_all('.my-b.on','e=>e.length')==2,'a card can be removed')
        await pg.click('.my-b:not(.on)'); ok(await pg.eval_on_selector_all('.my-b.on','e=>e.length')==3,'and put back')
        await pg.click('[data-tkw="0"]'); await pg.wait_for_timeout(400); s=await prog(); ok(any(x['w']=='to be on call' for x in s['m']['gl']),'a phrase goes to the dictionary')
        # the same report again
        await pg.click('#tkNew'); await pg.click('#tkHave'); await pg.fill('#tkTxt',REPORT); await pg.click('#tkAdd'); await pg.wait_for_selector('.tk-errs .my-r')
        await pg.wait_for_timeout(400); s2=await prog(); ok(len(s2['m']['tk'])==1 and s2['us']['5']['e']['sa']==2,'the same report is not counted twice')
        # parsing: everything in one line, no REPORT
        r=await pg.evaluate("t=>window.__eguTalk.parse(t)","GOOD: ок ERROR: She go home. RIGHT: She goes home. WHY: -s RU: Она идёт домой. UNIT: 2 END")
        ok(len(r['err'])==1 and r['err'][0]['fixed']=='She goes home.' and r['err'][0]['unit']=='2','one-line report')
        r=await pg.evaluate("t=>window.__eguTalk.parse(t)","REPORT\nGOOD: Отлично!\nEND"); ok(r['ok'] and not r['err'],'a talk without mistakes')
        r=await pg.evaluate("t=>window.__eguTalk.parse(t)",'REPORT\nERROR: <img src=x onerror=alert(1)> go\nRIGHT: <b>goes</b>\nEND'); ok(len(r['err'])==1,'markup is only text')
        r=await pg.evaluate("t=>window.__eguTalk.parse(t)",'REPORT\nGOOD: ок\nERROR: He go home\nCORRECT: He goes home\nEND'); ok(not r['ok'] and r['lost']==1,'mistakes without RIGHT are not called a clean talk')
        r=await pg.evaluate("t=>window.__eguTalk.parse(t)",'REPORT\nGOOD: ок\nERROR: none\nEND'); ok(r['ok'] and not r['lost'],'«ERROR: none» is a clean talk')
        r=await pg.evaluate("t=>window.__eguTalk.parse(t)",'REPORT\nUSED: 5=good|partly|no; 7=partly\nEND'); ok(r['used']=={'7':'partly'},'a copied form is not praise')
        # review: mend first, after a success — from Russian
        mid=[m['id'] for u,m in my if u=='5'][0]
        async def card(reps):
            await pg.evaluate("a=>sessionStorage.setItem('patch',JSON.stringify(a))",[mid,T,reps]) # applied by PATCH before the page starts: the page itself saves on leaving
            await pg.reload(); await pg.wait_for_selector('#wMine'); await pg.click('#wMine'); await pg.wait_for_selector('.fc'); return await pg.evaluate('window.__eguCur()')
        await pg.goto(APP+'#weak'); await pg.wait_for_selector('#wMine'); await shot('weak')
        c=await card(0); ok(c['y']=='e','first the wrong sentence is mended'); await shot('card-e')
        await pg.goto(APP+'#weak'); c=await card(1)
        ok(c['y']=='t' and c['f']=='Вчера я ходил в больницу.','then the right one is said from Russian'); await shot('card-t')
        await pg.fill('#inp','Yesterday I went to the hospital'); await pg.press('#inp','Enter'); await pg.wait_for_selector('.fc.flipped'); ok(await pg.is_visible('.res.ok'),'and checked')
        w=await pg.evaluate('document.documentElement.scrollWidth'); ok(w<=390,'no sideways scroll')
        await b.close()
    print('errors',errs[:5]); sys.exit(1 if fails or errs else 0)
asyncio.run(main())
