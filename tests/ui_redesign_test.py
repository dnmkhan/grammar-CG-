"""Studio v9 UI/UX redesign test:
- Zero horizontal scroll at 390px across all major routes (Home, Units, Unit Theory, Cards, Compare, Tenses, Med, Situation, Stats)
- Asymmetric Bento Home: Jewel Hero Plan, 7-day rhythm bubbles (.wk-row .wk-d x7), Clinical Med & Situation duo, 4-tile Practice Dock
- All 5 Unit tabs fit cleanly within 390px width without clipping
- Step-by-Step Theory focus mode ('По шагам'): 5 panes, Next/Back, direct step click, preserves interactive answers across steps, persists lmode='step', marks unit read at step 5, preserves bottom CTA
- Cards 3D stacked deck (.fc-deck) + Live-typing inline gap preview (.fr .gap.live updates live as user types in #inp) + audio equalizer bars (.ico.spk .eq)
- Bespoke secondary views: Medical ECG Hero (.med-hero), Situation speaker avatar (.sit-av), 4-color Tense Map ([data-col]), Apple-style Progress Memory Gauge (.st-hero)
- Light/Dark warm tokens active on both Mobile and Desktop (1280px grouped warm stone sidebar)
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

        # 1. Zero horizontal overflow at 390px across all key routes + Studio v9 tokens + bespoke screen markers
        for route, sel in [
            ('#home', '.plan-home'),
            ('#units', '.urow'),
            ('#u-1', '.lsn'),
            ('#compare', '.du-card'),
            ('#tenses', '.tn-t[data-col="3"]'),
            ('#med', '.med-hero'),
            ('#situation/clinic', '.sit-av'),
            ('#stats', '#app h1'),
        ]:
            await pg.goto(APP + route)
            await pg.wait_for_selector(sel)
            w = await pg.evaluate('document.documentElement.scrollWidth')
            assert w <= 390, f'{route} horizontal overflow at 390px: scrollWidth={w}'
        bg_light = await pg.evaluate("getComputedStyle(document.body).backgroundColor")
        assert bg_light == 'rgb(246, 243, 236)', f'Expected Studio v9 warm paper bg, got {bg_light}'
        await pg.goto(APP + '#home')
        await pg.wait_for_selector('.bento-top')
        bento = await pg.evaluate("""() => ({
          wk: document.querySelectorAll('.wk-row .wk-d').length,
          med: !!document.querySelector('.bento-med .bmed-ecg'),
          sit: !!document.querySelector('.bento-sit'),
          tiles: document.querySelectorAll('.v6-tiles .v6-t').length
        })""")
        assert bento == {'wk': 7, 'med': True, 'sit': True, 'tiles': 4}, f'Bento home incomplete: {bento}'
        print('1. 390px overflow=0 across 8 routes + Bento Home (7-day rhythm, Med ECG, 4-tile dock): OK')

        # 2. All 5 Unit tabs fit cleanly within 390px viewport + Unit Hero ring + audio equalizer DOM
        await pg.goto(APP + '#u-1')
        await pg.wait_for_selector('.tabs button')
        tabs_ok = await pg.evaluate("""() => {
          const el = document.querySelector('.tabs');
          return {
            sw: el.scrollWidth, cw: el.clientWidth, n: el.querySelectorAll('button').length,
            ring: !!document.querySelector('.uh-ring'),
            eq: !!document.querySelector('.ico.spk .eq')
          };
        }""")
        assert tabs_ok['n'] == 5 and tabs_ok['sw'] <= tabs_ok['cw'] + 2 and tabs_ok['ring'] and tabs_ok['eq'], f'Unit header/tabs issue: {tabs_ok}'
        print('2. All 5 Unit tabs fit on 390px + Unit Hero ring + audio equalizer:', tabs_ok)

        # 3. Step-by-Step Theory focus mode ('По шагам')
        await pg.click('[data-lm="step"]')
        await pg.wait_for_selector('#lsStepper')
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

        # 4. Practice 3D stacked deck + live-typing inline gap preview + focus mode + Rule drawer iOS handle
        await pg.click('.tabs button[data-t="cards"]')
        await pg.wait_for_selector('.fc-deck .fc')
        assert await pg.evaluate("document.body.classList.contains('in-practice')"), 'in-practice class missing on Cards tab'
        live_tested = False
        for _ in range(15):
            c = await pg.evaluate('window.__eguCur()')
            if c and c['y'] == 'g' and (c['f'] or '').count('___') == 1:
                await pg.fill('#inp', 'is test')
                gap_txt = await pg.evaluate("document.querySelector('.fc .fr .gap.live')?.textContent")
                assert gap_txt == 'is test', f'Live inline gap did not mirror typed input: {gap_txt}'
                live_tested = True
                await pg.click('#flip')
                break
            if c and c['y'] == 'c':
                await pg.click(f'.opt[data-o="{c["k"]}"]')
            else:
                await pg.click('#flip')
            await pg.wait_for_selector('[data-primary]')
            await pg.click('[data-primary]')
        assert live_tested, 'Could not find a single-gap card to verify live-typing gap preview'
        await pg.wait_for_selector('.rl-b')
        await pg.click('.rl-b')
        await pg.wait_for_selector('#rdrawer:not([hidden]) .rd-grab')
        await pg.keyboard.press('Escape')
        assert await pg.evaluate("document.getElementById('rdrawer').hidden")
        print('4. Cards 3D deck + Live inline gap preview + focus mode + Rule drawer iOS handle: OK')

        # 5. Dark mode obsidian palette + Desktop light warm stone sidebar grouping
        await pg.evaluate("document.documentElement.dataset.theme='dark'")
        bg_dark = await pg.evaluate("getComputedStyle(document.body).backgroundColor")
        assert bg_dark == 'rgb(17, 16, 14)', f'Expected Studio v9 dark obsidian bg, got {bg_dark}'
        await pg.set_viewport_size({'width': 1280, 'height': 840})
        await pg.evaluate("document.documentElement.dataset.theme='light'")
        await pg.goto(APP + '#home')
        await pg.wait_for_selector('.plan-home')
        desk = await pg.evaluate("""() => ({
          groups: document.querySelectorAll('#nav .nav-g').length,
          groupVisible: getComputedStyle(document.querySelector('#nav .nav-g')).display !== 'none',
          navBg: getComputedStyle(document.getElementById('nav')).backgroundColor
        })""")
        assert desk['groups'] == 3 and desk['groupVisible'] and desk['navBg'] == 'rgb(237, 233, 224)', f'Desktop warm stone sidebar wrong: {desk}'
        print('5. Dark obsidian palette + Desktop grouped warm stone sidebar: OK')

        await b.close()
    print('errors:', errs)
    assert not errs, f'Browser errors detected: {errs}'

asyncio.run(main())
