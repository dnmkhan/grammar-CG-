"""Kazakh version: complete interface, common progress, all 152 units in Kazakh, the switch, 390 px layout, offline."""
import asyncio, re, subprocess, sys, os
from playwright.async_api import async_playwright
from common import CHROME, SITE, ls_answer, step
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
            await g.mouse.move(1, 1)   # a tile under the mouse moves its arrow by 3 px: that is not a text that does not fit
            for m in RU.finditer(await g.inner_text('body')):
                if not OKRU.search(m[0]): errs.append(f'{n}: Russian text «{m[0].strip()[:90]}»')
            over = await g.evaluate("""()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('page is wider than the screen');
              document.querySelectorAll('button,.chip,.btn').forEach(e=>{if(e.offsetWidth&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow!=='hidden')o.push(e.textContent.trim().slice(0,40))});return o}""")
            for o in over: errs.append(f'{n}: does not fit «{o}»')
        for h in ('#home', '#units', *('#u-%d' % i for i in range(1, 146, 7)), *('#u-a%d' % i for i in range(1, 8)), '#compare', '#compare-ps-pc', '#situation', '#med', '#blocks', '#review', '#weak', '#test', '#tenses', '#hear', '#verbs', '#speak', '#talk', '#audio', '#stats', '#prefs', '#plan', '#diag'):
            await go(h); await clean(h)
            if h.startswith('#u-'):   # the rule on one page, every case open
                await g.click('#lesson [data-lm="sum"]'); await g.click('#rule [data-acall]'); await g.evaluate("document.querySelectorAll('#rule .ls-mb').forEach(b=>b.click())"); await clean(h + ' rule')
                no = await g.evaluate("[...document.querySelectorAll('#rule .no')].map(e => e.textContent).filter(t => /^\\((а )?не /.test(t))")
                if no: errs.append(f'{h}: «не» = «или» in Kazakh, right words are struck out: {no[:2]}')
        # the lesson by steps, then the other steps of a topic
        for u in ('1', '15', '29', '89', 'a5'):
            await go('#home', 100); await go('#u-' + u, 200)
            if await g.query_selector('#rule'): await g.click('#rule [data-lm="full"]')
            await g.click('#lsGo')
            for i in range(60):
                L = await g.evaluate('window.__eguLs()'); await clean(f"#u-{u} {L['key']}")
                if L['key'] == 'sum': break
                if L['k'] == 'q': await ls_answer(g, i % 3 > 0); await clean(f"#u-{u} {L['key']} answered")
                await g.click('#lsNx')
            await g.click('.fx-x')
            for t in ('cards', 'quiz', 'listen', 'speak'): await step(g, t, False); await g.wait_for_timeout(80); await clean(f'#u-{u} {t}')
            await step(g, 'listen'); await g.click('#shCfg'); await clean(f'#u-{u} player'); await g.keyboard.press('Escape'); await g.click('.fx-x')
        await go('#u-1')
        if 'қазір' not in await g.inner_text('#app') or await g.locator('#app .kk-n').count(): errs.append('unit 1 is not in Kazakh')
        # Kazakh prompts are graded like the Russian ones
        a = await g.evaluate("[__eguJudge('dbe1c124','She usually gets up at 6 in the morning.').ok,__eguJudge('dbe1c124','She usually get up at 6 in the morning.').ok,__eguCard('dbe1c124').f]")
        if a[0] is not True or a[1] is not False or 'she' not in a[2]: errs.append(f'grading {a}')
        # the whole course is in Kazakh: a changed Russian phrase must not quietly turn a unit back
        n = await g.evaluate("fetch('data/units.kk.json').then(r=>r.json()).then(u=>[u.length,u.filter(x=>x.nokk).map(x=>x.id).join(' ')])")
        if n[0] < 152 or n[1]: errs.append(f'units still in Russian: {n}')
        # repeated cards and speech blocks speak Kazakh too
        t = await g.evaluate("fetch('data/twins.kk.json').then(r=>r.text()).then(t=>t+' ')") + await g.evaluate("fetch('data/blocks.kk.json').then(r=>r.text())")
        m = re.search(r'.{30}\b(?:это|что|как|или|если|потому|чтобы|нужен|сейчас)\b.{30}', t)
        if m: errs.append('Russian in twins or blocks: ' + m[0])
        # «Мағынасын түсін» finds the same tables as in Russian (the words of the headings differ)
        sys.path.insert(0, os.path.join(ROOT, 'tools')); import json, kk
        U = json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8')); P = kk.load(os.path.join(ROOT, 'content/kk/ui.txt'))[0]
        rx = next(x for x in P if x.startswith('/пример|')); rr, rk = [re.compile(x[1:-2], re.I) for x in (rx, P[rx])]
        for a, k in zip(U, kk.units(U)[0]):
            for p1, p2 in zip(a['p'], k['p']):
                if p1.get('x') and not k.get('nokk'):
                    for x, y in zip(p1['x'][0], p2['x'][0]):
                        x, y = (z if isinstance(z, str) else z[0] for z in (x, y))
                        if bool(rr.search(x)) != bool(rk.search(y)): errs.append(f"unit {a['id']}: heading «{x}» → «{y}» changes the exercise")
                    # a table of words or a comparison, the first column as a heading: drawn in the same way in both languages
                    for q in ('/(^|\\|)(значение|', '/^(время|форма|'):
                        t = re.compile(next(x for x in P if x.startswith(q))[1:-2], re.I); h1, h2 = (['|'.join(z if isinstance(z, str) else z[0] for z in p['x'][0]).replace('**', '') for p in (p1, p2)])
                        if q[1] == '^': h1, h2 = h1.split('|')[0], h2.split('|')[0]
                        if bool(t.search(h1)) != bool(t.search(h2)): errs.append(f"unit {a['id']}: heading «{h1}» → «{h2}» changes the look of a table")
        # the language switch: big enough, both flags in sight, one tap anywhere
        for w in (320, 390, 1280):
            await g.set_viewport_size({'width': w, 'height': 844}); await go('#home', 300)
            z = await g.evaluate("(()=>{const e=document.querySelector('#hbLang'),r=e.getBoundingClientRect();return[r.width,r.height,r.right,e.querySelectorAll('svg').length,document.documentElement.scrollWidth]})()")
            if z[0] < 88 or z[1] < 44 or z[2] > w or z[3] != 2 or z[4] > w: errs.append(f'language switch at {w}px: {z}')
        await g.set_viewport_size({'width': 390, 'height': 844})
        # progress is common: started in Kazakh, seen in Russian
        await go('#u-2'); await step(g, 'cards'); await g.evaluate("document.querySelector('#sdk,#flip').click()"); await g.click('.flipped [data-primary]'); await g.wait_for_timeout(500); await g.click('.fx-x'); await g.click('#hbLang'); await g.wait_for_url('**/index.html*'); await step(g, 'cards', False)
        if 'Убрать из ежедневного повторения' not in await g.inner_text('#addRev') or await g.get_attribute('#addRev', 'aria-pressed') != 'true': errs.append('progress is not common')
        await g.goto(SITE); await g.wait_for_selector('#nav a'); await g.wait_for_timeout(300)
        if 'kk.html' in g.url: errs.append('Russian choice is not kept')
        await g.click('#hbLang'); await g.wait_for_url('**/kk.html*'); await g.goto(SITE + '#units'); await g.wait_for_url('**/kk.html*')
        # a phone in Kazakh: a newcomer gets Kazakh, a learner with progress is not moved
        for seed, want in (('', 'kk.html'), ("localStorage.setItem('egu5.progress.v1','{}')", 'index')):
            c2 = await b.new_context(viewport={'width': 390, 'height': 844}, locale='kk-KZ')
            if seed: await c2.add_init_script(seed)
            g2 = await c2.new_page(); await g2.goto(SITE); await g2.wait_for_selector('#nav a'); await g2.wait_for_timeout(500)
            if ('kk.html' in g2.url) != (want == 'kk.html'): errs.append(f'Kazakh phone, seed «{seed[:20]}»: {g2.url}')
            await c2.close()
        # a double tap switches once
        await go('#home', 300); await g.dblclick('#hbLang'); await g.wait_for_url('**/index.html*'); await g.wait_for_selector('#hbLang')
        if await g.evaluate("document.querySelector('#hbLang').classList.contains('kz')"): errs.append('switch shows the wrong language')
        await g.click('#hbLang'); await g.wait_for_url('**/kk.html*')
        # offline
        await g.wait_for_timeout(2500); await go('#home'); await c.set_offline(True)
        await g.reload(); await g.wait_for_selector('#nav a', timeout=15000)
        if 'Бүгін' not in await g.inner_text('#nav'): errs.append('offline page is not Kazakh')
        await b.close()
    print('errors', errs[:25])
asyncio.run(main())
