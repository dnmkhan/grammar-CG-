import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
import asyncio, json, datetime, os
from playwright.async_api import async_playwright
B='http://127.0.0.1:8766/index.html'
MOCK=open(os.path.join(HERE,'practice_test.py'),encoding='utf-8').read().split('INIT=r"""')[1].split('"""')[0]
os.makedirs(os.path.join(HERE,'shots','v6'),exist_ok=True)
SH=os.path.join(HERE,'shots','v6')+'/'
t=(datetime.date.today()-datetime.date(1970,1,1)).days
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))
days={ (datetime.date.today()-datetime.timedelta(days=i)).isoformat():{'n':10,'nw':0,'q':1,'a':10} for i in [1,2,3,4,5,6,7,9,10] }
seed={'c':{c['id']:[t-1,3,250,2,0,t-4] for c in U[0]['c'][:8]},'ut':{'1':1,'2':1},'us':{'1':{'on':1},'2':{'on':1},'3':{'on':1}},'vb':{},'vts':0,'m':{'newPerDay':15,'days':days,'ts':1,'lastUnit':'2'}}
SEED="if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(seed))+");}"
async def answer_q(pg,box='#quizBox'):
    c=await pg.evaluate('window.__eguCur()')
    if c['y']=='b':
        for i in range(len(c['w'])): await pg.click(f'{box} [data-bp="{i}"]')
        await pg.click(f'{box} #btChk')
    elif c['y']=='c': await pg.click(f'{box} .opt[data-o="{c["k"]}"]')
    else:
        await pg.fill('#qin',c['a'][0].replace('**','')); await pg.click('#qchk')
        if await pg.query_selector('#selfOk'): await pg.click('#selfOk')
    await pg.wait_for_selector('#qnext'); await pg.click('#qnext'); await pg.wait_for_timeout(60)
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        await ctx.add_init_script(MOCK); await ctx.add_init_script(SEED); await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and 'net::' not in m.text and errs.append(m.text))
        await pg.goto(B+'#home'); await pg.wait_for_selector('.v6-tiles')
        print('home goal:',(await pg.inner_text('.v6-goal')).replace('\n',' | '))
        await pg.screenshot(path=SH+'home.png',full_page=True)
        # duels list + page + quiz
        await pg.goto(B+'#compare'); await pg.wait_for_selector('.du-card')
        print('duel cards:',len(await pg.query_selector_all('.du-card')),'rec:',len(await pg.query_selector_all('.du-rec')))
        await pg.screenshot(path=SH+'compare.png',full_page=True)
        await pg.click('.du-card'); await pg.wait_for_selector('.du-cols')
        print('duel page:',(await pg.inner_text('.du-head h1')), 'cols',len(await pg.query_selector_all('.du-col')))
        await pg.screenshot(path=SH+'duel.png',full_page=True)
        await pg.click('#duGo'); await pg.wait_for_selector('#quizBox .fc')
        unit_visible=await pg.query_selector('#quizBox .ty-r a')
        print('unit hidden before answer:',unit_visible is None)
        for _ in range(12): await answer_q(pg)
        print('duel result:',(await pg.inner_text('.done .acc')))
        await pg.click('#endQ'); await pg.wait_for_selector('.du-act')
        print('score line:',(await pg.inner_text('.du-act .small'))[-40:])
        # blitz
        await pg.click('#duBz'); await pg.wait_for_selector('.bz-top')
        for _ in range(5):
            c=await pg.evaluate("(()=>{const o=[...document.querySelectorAll('.sess .opt')];return o.length})()")
            await pg.click('.sess .opt')  # first option, may be wrong
            await pg.wait_for_timeout(40)
        await pg.screenshot(path=SH+'blitz.png')
        await pg.click('#bzStop'); await pg.wait_for_selector('.done .acc')
        print('blitz result:',(await pg.inner_text('.done p.muted')))
        # tenses
        await pg.goto(B+'#tenses'); await pg.wait_for_selector('.tn-t')
        print('tense tiles:',len(await pg.query_selector_all('.tn-t')))
        await pg.click('.tn-t[data-tn="6"]'); await pg.wait_for_selector('#tnDet')
        print('tense det:',(await pg.inner_text('#tnDet h2')))
        await pg.screenshot(path=SH+'tenses.png',full_page=True)
        await pg.click('#tnGo'); await pg.wait_for_selector('#quizBox .fc')
        print('tense q label:',await pg.inner_text('#quizBox .ty span'))
        for _ in range(12): await answer_q(pg)
        print('tense result:',await pg.inner_text('.done .acc'))
        # glossary: tap word in unit example
        await pg.goto(B+'#u-1'); await pg.click('#lesson [data-lm="sum"]'); await pg.click('[data-acall]'); await pg.wait_for_selector('.ex .en')
        pt=await pg.evaluate("""(()=>{const el=document.querySelector('.lsn .ex .en');el.scrollIntoView({block:'center'});const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=tw.nextNode()){const m=n.textContent.match(/[A-Za-z]{4,}/);if(m){const r=document.createRange();r.setStart(n,m.index+1);r.setEnd(n,m.index+2);const b=r.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,w:m[0]};}}})()""")
        await pg.mouse.click(pt['x'],pt['y']); await pg.wait_for_selector('#dx:not([hidden]) [data-dxsave]',timeout=8000)
        pt['w']=await pg.get_attribute('#dx [data-dxsave]','data-dxsave')
        print('card word:',await pg.inner_text('#dxT'),'saves',pt['w'])
        await pg.screenshot(path=SH+'gpop.png')
        await pg.click('#dx [data-dxsave]'); await pg.keyboard.press('Escape')
        await pg.goto(B+'#glossary'); await pg.wait_for_selector('.gl-r')
        print('glossary rows:',len(await pg.query_selector_all('.gl-r')))
        await pg.click('#glGo'); await pg.wait_for_selector('#gdI')
        w=await pg.inner_text('.gl-r b') if await pg.query_selector('.gl-r b') else pt['w']
        await pg.fill('#gdI',pt['w']); await pg.click('#gdC'); await pg.wait_for_selector('.res')
        print('drill:',await pg.inner_text('.res'))
        # palette
        await pg.goto(B+'#home'); await pg.wait_for_selector('#hbSearch')
        await pg.click('#hbSearch'); await pg.fill('#cmdQ','12'); await pg.wait_for_timeout(50)
        print('palette first:',await pg.inner_text('.cmdk-i.on'))
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300); print('hash after palette:',await pg.evaluate('location.hash'))
        # theme
        await pg.click('#hbTheme'); print('theme:',await pg.evaluate('document.documentElement.dataset.theme'))
        await pg.goto(B+'#compare'); await pg.wait_for_selector('.du-card'); await pg.screenshot(path=SH+'compare_dark.png')
        await pg.goto(B+'#tenses'); await pg.wait_for_selector('.tn-t'); await pg.click('.tn-t[data-tn="2"]'); await pg.screenshot(path=SH+'tenses_dark.png',full_page=True)
        await pg.click('#hbTheme')
        # verbs groups
        await pg.goto(B+'#verbs'); await pg.click('#vGrp'); await pg.wait_for_selector('.vg')
        print('verb groups:',await pg.eval_on_selector_all('.vg b','e=>e.map(x=>x.textContent.split(":")[0])'))
        await pg.screenshot(path=SH+'verbs_groups.png')
        # undo + slow answer in review
        await pg.goto(B+'#review'); await pg.click('#go'); await pg.wait_for_selector('#sessBox .fc')
        c=await pg.evaluate('window.__eguCur()')
        print('review unit hidden:',await pg.query_selector('#sessBox .ty-r a') is None)
        async def ans_card():
            c=await pg.evaluate('window.__eguCur()')
            if c['y']=='c': await pg.click(f'#sessBox .opt[data-o="{c["k"]}"]')
            elif c['y']=='b':
                for i in range(len(c['w'])): await pg.click(f'#sessBox [data-bp="{i}"]')
                await pg.click('#sessBox #btChk')
            elif c['y']=='q': await pg.click('#flip')
            else:
                await pg.fill('#inp',c['a'][0].replace('**','')); await pg.click('#chk')
            await pg.wait_for_selector('#sessBox [data-g]')
        await ans_card()
        print('unit shown after answer:',await pg.locator('#sessBox .rl-b').count()==1 and await pg.query_selector('#sessBox .ty-r a') is None)
        await pg.click('#sessBox [data-primary]'); await pg.wait_for_selector('#sUndo')
        await pg.click('#sUndo'); await pg.wait_for_selector('#sessBox [data-g]')
        print('undo restored flipped:',await pg.query_selector('#sessBox .fc.flipped') is not None)
        await pg.click('#sessBox [data-primary]'); await pg.wait_for_selector('#sessBox .fc:not(.flipped)')
        await pg.wait_for_timeout(19500)
        await ans_card()
        print('slow note:',(await pg.inner_text('#sessBox .nx'))[:90],'| primary g =',await pg.get_attribute('#sessBox [data-primary]','data-g'))
        # plan has duel step (units 1,2,3 started)
        await pg.goto(B+'#plan'); await pg.wait_for_selector('.pl-list')
        print('plan steps:',await pg.eval_on_selector_all('.pl-s b','e=>e.map(x=>x.textContent)'))
        await pg.goto(B+'#test'); await pg.wait_for_selector('#tBz'); await pg.screenshot(path=SH+'test.png')
        await b.close()
    print('errors',errs)
asyncio.run(main())
