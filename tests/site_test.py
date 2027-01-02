import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME, step
import asyncio, json
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:8767/'
TASK={"task":"Расскажи, с какого года ты живёшь в Алматы и как долго учишься.","goal":"for / since","starters":["I have lived","I've been studying"],"words":["since — с","for — в течение"]}
CHECK={"score":80,"target_ok":"good","target_note":"Хорошо.","corrected":"I have lived in Almaty since 2019.","natural":"I've lived in Almaty since 2019.",
 "errors":[{"wrong":"for 2019","right":"since 2019","why":"После since — точка начала.","unit":"12","target":True,"sentence":"I have lived in Almaty for 2019.","fixed":"I have lived in Almaty since 2019."}],"good":"Понятно.","tip":"since + год."}
async def main():
    errs=[];reqs=[]
    async def api(route):
        r=route.request;h=r.headers;body=json.loads(r.post_data or '{}');reqs.append({'model':body.get('model'),'hdr':h.get('anthropic-dangerous-direct-browser-access'),'key':h.get('x-api-key')})
        if h.get('x-api-key')=='sk-ant-bad': return await route.fulfill(status=401,content_type='application/json',body=json.dumps({"type":"error","error":{"type":"authentication_error","message":"invalid x-api-key"}}),headers={'access-control-allow-origin':'*'})
        p=body['messages'][0]['content']
        out={"ok":True} if '"ok":true' in p else TASK if 'Write ONE short' in p else CHECK
        txt=('```json\n'+json.dumps(out,ensure_ascii=False)+'\n```') if out is TASK else json.dumps(out,ensure_ascii=False)
        await asyncio.sleep(0.3)
        await route.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps({"content":[{"type":"text","text":txt}],"stop_reason":"end_turn"}))
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('https://api.anthropic.com/**',api)
        await ctx.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:m.type=='error' and errs.append('console: '+m.text))
        await pg.goto(BASE+'#home'); await pg.wait_for_selector('.plan-home')
        await pg.wait_for_function("navigator.serviceWorker.ready.then(()=>true)")
        await pg.reload(); await pg.wait_for_selector('.plan-home')
        print('sw controls:',await pg.evaluate('!!navigator.serviceWorker.controller'))
        print('manifest:',await pg.evaluate("fetch('manifest.webmanifest').then(r=>r.json()).then(j=>j.short_name+' '+j.icons.length)"))
        print('plan steps (no key):',await pg.evaluate("JSON.parse(localStorage.getItem('egu5.progress.v1')).m.plan.steps.map(s=>s.k)"))
        await pg.goto(BASE+'#u-12'); await step(pg,'speak',False); await pg.wait_for_timeout(300)
        t=await pg.inner_text('.pr'); print('speak no key:',t.replace('\n',' ')[:150]); assert 'Подключить проверку ИИ' in t and await pg.is_visible('.pr a[href="#prefs"]') and await pg.inner_text('#prFree')=='Начать' and not await pg.query_selector('#prTask')
        await pg.click('#prFree'); await pg.fill('#prIn','I have lived here for three years.'); await pg.click('#prKeep'); await pg.wait_for_selector('.fin'); assert await pg.query_selector('.stp [data-t=speak].d'),'an answer without a check is a done step'
        await pg.goto(BASE+'#prefs'); await pg.wait_for_selector('#apiKey')
        await pg.fill('#apiKey','sk-ant-bad'); await pg.click('#apiSave'); await pg.wait_for_selector('#apiTest'); await pg.click('#apiTest'); await pg.wait_for_timeout(800)
        print('bad key ->',await pg.text_content('#apiSt'))
        await pg.fill('#apiKey','sk-ant-good-1234'); await pg.click('#apiSave'); await pg.wait_for_selector('#apiTest'); await pg.click('#apiTest'); await pg.wait_for_timeout(800)
        print('good key ->',await pg.text_content('#apiSt'))
        await pg.screenshot(path=HERE+'/shots/90_site_prefs.png',full_page=True)
        await pg.click('#exp'); await pg.wait_for_timeout(200); print('export has key:', 'sk-ant' in await pg.input_value('#io'))
        print('plan steps (key):',await pg.evaluate("(JSON.parse(localStorage.getItem('egu5.progress.v1')).m.plan||{steps:[]}).steps.map(s=>s.k)"))
        await pg.goto(BASE+'#u-12'); await step(pg,'speak',False)
        await pg.wait_for_selector('#prTask:not([disabled])'); await pg.click('#prTask'); await pg.wait_for_selector('.pr-q',timeout=6000)
        await pg.fill('#prIn','I have lived in Almaty for 2019. I study medicine for three years.'); await pg.click('#prChk'); await pg.wait_for_selector('.pr-r',timeout=8000)
        print('speak result errors shown:',await pg.eval_on_selector_all('.pr-e','e=>e.length'))
        await pg.screenshot(path=HERE+'/shots/91_site_speak.png',full_page=True)
        print('requests:',reqs)
        # offline download
        await pg.goto(BASE+'#prefs'); await pg.wait_for_function("/МБ/.test(document.querySelector('#offMy').textContent)")
        mb=lambda s: int(''.join(ch for ch in s if ch.isdigit())); a,b0=mb(await pg.text_content('#offMy')),mb(await pg.text_content('#offDl')); print('offline sizes, my topics / the book:',a,b0)
        if not 5<a<b0/2 or b0<100: errs.append(f'offline sizes {a} / {b0}')
        await pg.click('#offMy'); await pg.wait_for_function("document.querySelector('#offSt').textContent.includes('Озвучка твоих тем')",timeout=120000)
        if await pg.is_visible('#offMy'): errs.append('«my topics» is still offered after the download')
        have=await pg.evaluate("fetch('audio/index.json').then(r=>r.json()).then(async j=>{const c=await caches.open((await caches.keys()).find(k=>/aud/.test(k)));return [!!(await c.match('audio/sit.mp3')),!!(await c.match('audio/u140.mp3'))]})"); print('dialogues saved, a far unit not:',have)
        if have!=[True,False]: errs.append(f'packs of my topics: {have}')
        await pg.click('#offDl')
        await pg.wait_for_function("document.querySelector('#offSt').textContent.includes('Вся озвучка')",timeout=180000)
        print('offline:',await pg.text_content('#offSt'))
        await pg.wait_for_function("caches.open('egu-dict-v1').then(c=>c.keys()).then(k=>k.length===2)",timeout=60000); print('the big dictionary is saved for offline too')
        await ctx.set_offline(True)
        await pg.goto(BASE+'#u-5'); await pg.wait_for_selector('.lsn',timeout=10000)
        print('offline lesson OK')
        await pg.click('.spk >> nth=0'); await pg.wait_for_timeout(1500)
        c2=await b.new_context(); q=await c2.new_page()      # a clean context: with ctx.route() Playwright itself fails such a request
        await q.goto(BASE); await q.wait_for_function('navigator.serviceWorker.controller',timeout=20000); size="fetch('audio/u005.mp3').then(async r=>r.ok?(await r.arrayBuffer()).byteLength:0).catch(()=>0)"
        n1=await q.evaluate(size); await q.wait_for_timeout(600); await c2.set_offline(True); await q.goto(BASE+'#u-5'); await q.wait_for_selector('.lsn'); n2=await q.evaluate(size); print('recording offline:',n1,n2)
        if not n1 or n1!=n2: errs.append(f'the saved recording is not served offline: {n1} / {n2}')
        await c2.close()
        await ctx.set_offline(False)
        d=await b.new_page(viewport={'width':1280,'height':860}); await d.route(lambda u:'fonts.g' in u, lambda r:r.abort())
        await d.goto(BASE+'#prefs'); await d.wait_for_selector('#apiKey'); await d.wait_for_timeout(400); await d.screenshot(path=HERE+'/shots/92_site_desk.png')
        await b.close()
    print('errors',[e for e in errs if 'fonts' not in e and 'ERR_FAILED' not in e][:8])
asyncio.run(main())
