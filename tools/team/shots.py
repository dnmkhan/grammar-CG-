#!/usr/bin/env python3
"""Pictures and measurements of the app for the design round and for a builder who changed the look.

  shots.py [route …]   builds nothing: run tools/build.py first. Writes .ai-out/shots/*.png (390 px, a learner with progress) and pages.md
"""
import asyncio, functools, http.server, json, os, sys, threading
ROOT = os.getcwd(); sys.path.insert(0, os.path.join(ROOT, 'tests'))
import layout_test as L
from playwright.async_api import async_playwright
DST = os.path.join(ROOT, '.ai-out', 'shots'); os.makedirs(DST, exist_ok=True)
ROUTES = sys.argv[1:] or ['home', 'plan', 'units', 'u-1', 'u-1/cards', 'u-1/quiz', 'u-27', 'review', 'speak', 'blocks', 'stats', 'compare', 'verbs', 'med', 'prefs']
DARK = set(sys.argv[1:]) or {'home', 'u-1', 'u-1/cards'}
MEASURE = """()=>{const v=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden',a=document.querySelector('#app'),c=[...a.querySelectorAll('button,a,input,select,textarea,summary')].filter(v);
 return {screens:+(document.documentElement.scrollHeight/innerHeight).toFixed(1),words:a.innerText.split(/\\s+/).filter(Boolean).length,controls:c.length,onFirst:c.filter(e=>e.getBoundingClientRect().top<innerHeight).length,small:c.filter(e=>{const r=e.getBoundingClientRect();return r.height<40&&!e.closest('p,li')}).length,h1:(a.querySelector('h1')||{}).innerText||''}}"""


async def main():
    h = functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=os.path.join(ROOT, 'dist', 'site'))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
    rows = ['page | theme | height in screens | words | controls | controls on the first screen | controls lower than 40 px | file', '--|--|--|--|--|--|--|--']
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=L.CHROME, args=['--no-sandbox'])
        for theme in ('light', 'dark'):
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, color_scheme=theme, reduced_motion='reduce', service_workers='block')
            await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1'," + json.dumps(json.dumps(L.learner(0))) + ")")
            pg = await ctx.new_page(); await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html#home'); await pg.wait_for_selector('.plan-home')
            for r in ROUTES:
                if theme == 'dark' and r not in DARK:
                    continue
                route, _, tab = r.partition('/') if r.startswith('u-') else (r, '', '')
                await L.go(pg, 'home', 120); await L.go(pg, route, 400)
                if tab:
                    await pg.evaluate("t=>document.querySelector('.tabs button[data-t=\"'+t+'\"]').click()", tab); await pg.wait_for_timeout(300)
                f = r.replace('/', '-') + ('-dark' if theme == 'dark' else '') + '.png'
                m = await pg.evaluate(MEASURE); await pg.screenshot(path=os.path.join(DST, f))
                rows.append(f"#{r} {m['h1']!r} | {theme} | {m['screens']} | {m['words']} | {m['controls']} | {m['onFirst']} | {m['small']} | .ai-out/shots/{f}")
        await b.close()
    open(os.path.join(DST, 'pages.md'), 'w', encoding='utf-8').write('\n'.join(rows)); print('\n'.join(rows))
asyncio.run(main())
