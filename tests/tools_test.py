import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from common import CHROME, APP, SITE
from playwright.async_api import async_playwright
t=(datetime.date.today()-datetime.date(1970,1,1)).days
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8'))
seed={'c':{c['id']:[t-1,3,250,2,0,t-4] for c in U[0]['c'][:6]},'ut':{'1':1},'us':{'1':{'on':1}},'vb':{},'vts':0,'m':{'newPerDay':15,'days':{},'ts':1}}
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required'])
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,permissions=['microphone'])
        await ctx.add_init_script("if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(seed))+");}")
        await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        # rule drawer after answering a card
        await pg.goto(APP+'#review'); await pg.click('#go'); await pg.wait_for_selector('#sessBox .fc')
        c=await pg.evaluate('window.__eguCur()')
        if c['y']=='c': await pg.click(f'#sessBox .opt[data-o="{c["k"]}"]')
        elif c['y']=='q': await pg.click('#flip')
        else: await pg.click('#flip')
        await pg.wait_for_selector('.rl-b'); await pg.click('.rl-b'); await pg.wait_for_selector('#rdrawer:not([hidden]) .rd-p li')
        print('drawer:',await pg.inner_text('#rdrawer h3'),'| points',len(await pg.query_selector_all('#rdrawer .rd-p li')))
        await pg.screenshot(path=HERE+'/shots/drawer.png')
        await pg.keyboard.press('Escape'); print('drawer closed:',await pg.evaluate("document.getElementById('rdrawer').hidden"))
        print('session intact:',await pg.query_selector('#sessBox .fc') is not None)
        # record yourself (site, fake microphone)
        await pg.goto(SITE+'#u-1'); await pg.wait_for_selector('.tabs'); await pg.click('.tabs button[data-t="listen"]')
        await pg.wait_for_selector('#recGo'); await pg.click('#recGo'); await pg.wait_for_timeout(1500)
        print('recording state:',await pg.inner_text('#recGo')); await pg.click('#recGo'); await pg.wait_for_selector('#recCmp:not([disabled])',timeout=5000)
        print('compare enabled:',await pg.inner_text('#recSt'))
        await pg.click('#recMe'); await pg.wait_for_timeout(800); print('after play:',await pg.inner_text('#recSt'))
        await pg.screenshot(path=HERE+'/shots/recbar.png')
        # backup to file and back
        await pg.goto(SITE+'#prefs'); await pg.wait_for_selector('#bkSave')
        async with pg.expect_download() as dl: await pg.click('#bkSave')
        d=await dl.value; path=await d.path(); data=json.load(open(path)); print('backup file has cards:',len(data['c']),'| has key fields:',any(k in json.dumps(data) for k in ['sk-ant','apikey']))
        await pg.set_input_files('#bkLoad',path); await pg.wait_for_selector('#mYes'); print('restore asks confirmation: yes')
        await b.close()
    print('errors',errs)
asyncio.run(main())
