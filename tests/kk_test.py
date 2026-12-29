"""Kazakh version: complete interface, common progress, a unit in Kazakh and one still in Russian, the switch, 390 px layout, offline."""
import asyncio, re, subprocess, sys, os
from playwright.async_api import async_playwright
from common import CHROME, SITE
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'kk.py'), 'check'], capture_output=True, text=True)
errs = [] if r.returncode == 0 else ['no Kazakh for a phrase of the interface: ' + r.stdout[-600:]]
# Russian-only letters or words on a page that has to be Kazakh
RU = re.compile(r'[^\n]*(?:\b(?:это|или|что|как|для|если|твой|тема|темы|слова|карточки|ответ|повтор\w*)\b|[а-я]+(?:ться|ешь|ишь|ого|ать)\b)[^\n]*', re.I)
OKRU = re.compile(r'Русский|Язык|Рус$|На экран')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        c = await b.new_context(viewport={'width': 390, 'height': 844}); g = await c.new_page()
        g.on('pageerror', lambda e: errs.append('page: ' + str(e)[:200]))
        async def go(h, w=700):
            await g.goto(SITE + 'kk.html' + h); await g.wait_for_selector('#app h1, #app .btn', timeout=20000); await g.wait_for_timeout(w)
        async def clean(n):
            for m in RU.finditer(await g.inner_text('body')):
                if not OKRU.search(m[0]): errs.append(f'{n}: Russian text «{m[0].strip()[:90]}»')
            over = await g.evaluate("""()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('page is wider than the screen');
              document.querySelectorAll('button,.chip,.btn').forEach(e=>{if(e.offsetWidth&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow!=='hidden')o.push(e.textContent.trim().slice(0,40))});return o}""")
            for o in over: errs.append(f'{n}: does not fit «{o}»')
        for h in ('#home', '#units', *('#u-%d' % i for i in range(1, 13)), '#compare', '#compare-ps-pc', '#situation', '#med', '#blocks', '#review', '#weak', '#test', '#tenses', '#hear', '#verbs', '#speak', '#talk', '#audio', '#stats', '#prefs', '#plan', '#diag'):
            await go(h); await clean(h)
        await go('#u-1')
        if 'қазір' not in await g.inner_text('#app') or await g.locator('#app .kk-n').count(): errs.append('unit 1 is not in Kazakh')
        # Kazakh prompts are graded like the Russian ones
        a = await g.evaluate("[__eguJudge('dbe1c124','She usually gets up at 6 in the morning.').ok,__eguJudge('dbe1c124','She usually get up at 6 in the morning.').ok,__eguCard('dbe1c124').f]")
        if a[0] is not True or a[1] is not False or 'she' not in a[2]: errs.append(f'grading {a}')
        await go('#u-50')
        if not await g.locator('#app .kk-n').count(): errs.append('a unit without Kazakh has no note')
        # repeated cards and speech blocks speak Kazakh too
        t = await g.evaluate("fetch('data/twins.kk.json').then(r=>r.text()).then(t=>t+' ')") + await g.evaluate("fetch('data/blocks.kk.json').then(r=>r.text())")
        m = re.search(r'.{30}\b(?:это|что|как|или|если|потому|чтобы|нужен|сейчас)\b.{30}', t)
        if m: errs.append('Russian in twins or blocks: ' + m[0])
        # progress is common: started in Kazakh, seen in Russian
        await go('#u-1'); await g.click('#addRev'); await g.click('#hbLang'); await g.wait_for_url('**/index.html*'); await g.wait_for_selector('#addRev')
        if 'В повторении' not in await g.inner_text('#addRev'): errs.append('progress is not common')
        await g.goto(SITE); await g.wait_for_selector('#nav a'); await g.wait_for_timeout(300)
        if 'kk.html' in g.url: errs.append('Russian choice is not kept')
        await g.click('#hbLang'); await g.wait_for_url('**/kk.html*'); await g.goto(SITE + '#units'); await g.wait_for_url('**/kk.html*')
        # offline
        await g.wait_for_timeout(2500); await go('#home'); await c.set_offline(True)
        await g.reload(); await g.wait_for_selector('#nav a', timeout=15000)
        if 'Бүгін' not in await g.inner_text('#nav'): errs.append('offline page is not Kazakh')
        await b.close()
    print('errors', errs[:25])
asyncio.run(main())
