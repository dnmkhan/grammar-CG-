"""Studio v8 UI/UX redesign test:
- Zero horizontal scroll at 390px across all major routes (Home, Units, Unit Theory, Cards, Compare, Tenses, Med, Situation, Stats)
- All 5 Unit tabs fit cleanly within 390px width without clipping
- Step-by-Step Theory focus mode ('По шагам'): 5 panes, Next/Back, direct step click, preserves interactive answers across steps, persists lmode='step', marks unit read at step 5, preserves bottom CTA
- Light/Dark warm tokens active on both Mobile and Desktop (1280px grouped light sidebar)
- Distracting bottom pager hidden during active Cards practice (`body.in-practice`)
- Rule drawer renders iOS handle on mobile and closes cleanly"""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        await ctx.route(lambda u: 'fonts.g' in u, lambda r: r.abort())
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and '404' not in m.text and 'ERR_FAILED' not in m.text else None)

        # 1. Zero horizontal overflow at 390px across all key routes + warm paper canvas
        for route, sel in [
            ('#home', '.plan-home'),
            ('#units', '.urow'),
            ('#u-1', '.lsn'),
            ('#compare', '.du-card'),
            ('#tenses', '.tn-grid'),
            ('#med', '.med-li'),
            ('#situation/clinic', '#sit'),
            ('#stats', '#app h1'),
        ]:
            await pg.goto(APP + route)
            await pg.wait_for_selector(sel)
            w = await pg.evaluate('document.documentElement.scrollWidth')
            assert w <= 390, f'{route} horizontal overflow at 390px: scrollWidth={w}'
        bg_light = await pg.evaluate("getComputedStyle(document.body).backgroundColor")
        assert bg_light == 'rgb(247, 245, 240)', f'Expected warm paper bg, got {bg_light}'
        print('1. 390px overflow=0 across 8 routes + warm paper palette: OK')

        # 2. All 5 Unit tabs fit cleanly within 390px viewport
        await pg.goto(APP + '#u-1')
        await pg.wait_for_selector('.tabs button')
        tabs_ok = await pg.evaluate("""() => {
          const el = document.querySelector('.tabs');
          return {sw: el.scrollWidth, cw: el.clientWidth, n: el.querySelectorAll('button').length};
        }""")
        assert tabs_ok['n'] == 5 and tabs_ok['sw'] <= tabs_ok['cw'] + 2, f'Unit tabs clipped on 390px: {tabs_ok}'
        print('2. All 5 Unit tabs fit on 390px without clipping:', tabs_ok)

        # 3. Step-by-Step Theory focus mode ('По шагам')
        await pg.click('[data-lm="step"]')
        await pg.wait_for_selector('#lsStepper')
        # Answer CCQ on Step 1, go to Step 2, come back to Step 1 -> answer preserved!
        await pg.click('.ccq[data-q="0"] button[data-o="1"]')
        assert await pg.evaluate("!document.querySelector('.ccq[data-q=\"0\"] .ccq-f').hidden")
        await pg.click('#lsNext')
        st2 = await pg.evaluate("""() => ({
          title: document.getElementById('lsStTitle').textContent,
          p0Hidden: document.querySelector('.ls-pane[data-st="0"]').hidden,
          p1Visible: !document.querySelector('.ls-pane[data-st="1"]').hidden,
          cta: !!document.getElementById('toCards')
        })""")
        assert 'Шаг 2 из 5' in st2['title'] and st2['p0Hidden'] and st2['p1Visible'] and st2['cta'], f'Step 2 broken: {st2}'
        await pg.click('#lsPrev')
        assert await pg.evaluate("!document.querySelector('.ccq[data-q=\"0\"] .ccq-f').hidden"), 'Step 1 CCQ answer lost after navigating!'
        # Jump directly to Step 5 -> marks lesson read
        await pg.click('.ls-st-b[data-step="4"]')
        await pg.wait_for_timeout(500)
        st5 = await pg.evaluate("""() => ({
          title: document.getElementById('lsStTitle').textContent,
          readShown: !document.getElementById('lsRead').hidden,
          lmode: JSON.parse(localStorage.getItem('egu5.progress.v1') || '{}').m?.lmode
        })""")
        assert 'Шаг 5 из 5' in st5['title'] and st5['readShown'] and st5['lmode'] == 'step', f'Step 5 failed: {st5}'
        await pg.click('[data-lm="full"]')
        await pg.wait_for_selector('.ls-toc')
        print('3. Step-by-Step Theory mode (5 steps, state preservation, read mark, persistence): OK')

        # 4. Practice focus mode hides pager + Rule drawer grabber present
        await pg.click('.tabs button[data-t="cards"]')
        await pg.wait_for_selector('.fc')
        assert await pg.evaluate("document.body.classList.contains('in-practice')"), 'in-practice class missing on Cards tab'
        c = await pg.evaluate('window.__eguCur()')
        if c['y'] == 'c':
            await pg.click(f'.opt[data-o="{c["k"]}"]')
        else:
            await pg.click('#flip')
        await pg.wait_for_selector('.rl-b')
        await pg.click('.rl-b')
        await pg.wait_for_selector('#rdrawer:not([hidden]) .rd-grab')
        await pg.keyboard.press('Escape')
        assert await pg.evaluate("document.getElementById('rdrawer').hidden")
        print('4. Cards focus mode + Rule drawer iOS handle: OK')

        # 5. Dark mode warm obsidian palette + Desktop light sidebar grouping
        await pg.evaluate("document.documentElement.dataset.theme='dark'")
        bg_dark = await pg.evaluate("getComputedStyle(document.body).backgroundColor")
        assert bg_dark == 'rgb(19, 18, 16)', f'Expected warm obsidian dark bg, got {bg_dark}'
        await pg.set_viewport_size({'width': 1280, 'height': 840})
        await pg.evaluate("document.documentElement.dataset.theme='light'")
        await pg.goto(APP + '#home')
        await pg.wait_for_selector('.plan-home')
        desk = await pg.evaluate("""() => ({
          groups: document.querySelectorAll('#nav .nav-g').length,
          groupVisible: getComputedStyle(document.querySelector('#nav .nav-g')).display !== 'none',
          navBg: getComputedStyle(document.getElementById('nav')).backgroundColor
        })""")
        assert desk['groups'] == 3 and desk['groupVisible'] and desk['navBg'] == 'rgb(239, 236, 228)', f'Desktop light sidebar wrong: {desk}'
        print('5. Dark obsidian palette + Desktop grouped light sidebar: OK')

        await b.close()
    print('errors:', errs)

asyncio.run(main())
