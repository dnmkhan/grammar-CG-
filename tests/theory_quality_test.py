import os, sys, re, json, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from common import CHROME, APP, SITE
from playwright.async_api import async_playwright

EMPTY = {'ошибка', 'случайно', 'так красивее', 'так принято', 'не знаю'}      # options that nobody would choose: the answer is given away
def cq_audit():
    out = []
    for u in json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8')):
        for i, c in enumerate(u['cq']):
            at = f"u-{u['id']} cq[{i}]"
            if len(set(c['o'])) != len(c['o']) or not 0 <= c['k'] < len(c['o']): out.append(at + ': options / k')
            if any((j == c['k']) == bool(c['ow'][j]) for j in range(len(c['o']))): out.append(at + ': every wrong option needs its own reason, the right one none')
            if EMPTY & {o.strip().lower() for o in c['o']}: out.append(at + ': an option nobody would choose')
            # the options look alike: one end mark for all, so the answer can't be seen by «!» (#92)
            if len({re.search(r'[.!?…]?$', o.strip()).group() for o in c['o']}) > 1: out.append(at + ': options end with different marks')
        # a «double» topic: the two questions after the rule check both halves
        if u['id'] in HALVES:
            t0, t1 = [(c['q'] + ' ' + ' '.join(c['o'])).lower() for c in u['cq']]
            h1, h2 = HALVES[u['id']]
            if not ((re.search(h1, t0) and re.search(h2, t1)) or (re.search(h1, t1) and re.search(h2, t0))):
                out.append(f"u-{u['id']} cq: the two questions don't check both halves of «{u['t']}»")
        # no question, filled with its answer, repeats an example or a card of the unit: the rule is asked, not a phrase recalled (#92)
        seen = {norm(e[0]) for p in u['p'] for e in p['e']} | {norm(c.get('full') or c['f']) for c in u['c']}
        for i, c in enumerate(u['cq']):
            filled = norm(re.sub(r'[(（].*$|[А-Яа-яЁё].*$', '', c['q']).replace('___', c['o'][c['k']]))
            if filled and filled in seen and f"{u['id']}:{i}" not in REPEAT_OK: out.append(f"u-{u['id']} cq[{i}]: repeats a sentence of the lesson")
        # 130–135, 137–145: the answer of a question after the rule is not already written in it (#107, #117, #125)
        if u['id'] in ('130', '131', '132', '133', '134', '135') or u['id'] in PHRASAL:
            for i, c in enumerate(u['cq']):
                if '___' in c['q'] and re.search(r'\b' + re.escape(c['o'][c['k']]) + r'\b', c['q'].replace('___', ''), re.I):
                    out.append(f"u-{u['id']} cq[{i}]: the right answer is already in the question")
        # 137–145 (phrasal verbs): one question asks the English form, the answer can't be seen without the English (#125)
        if u['id'] in PHRASAL:
            # a section «Другие …» groups its verbs by what the particle means, or says «Целиком»: not a bare list (#130)
            for p in u['p']:
                if p['h'].startswith(('Другие', 'Ещё')) and (p['d'][0].startswith('Ещё') or not re.search(r'\b[a-z]+ = |значит|Целиком', p['d'][0])):
                    out.append(f"u-{u['id']} «{p['h']}»: a bare list of verbs, name what the particle means")
            if not any(all(' ' in o and not re.search('[А-Яа-яЁё]', o) for o in c['o']) for c in u['cq']):
                out.append(f"u-{u['id']} cq: no question asks to choose the English form")
            seen_o = {norm(o) for c in u['cq'] for o in c['o'] if not re.search('[А-Яа-яЁё]', o)}
            if seen_o & seen | seen_o & {norm(m[0]) for m in u.get('m', [])} | seen_o & {norm(m[1]) for m in u.get('m', [])}:
                out.append(f"u-{u['id']} cq: an English option copies the lesson, a card or the mistakes box")
            for i, c in enumerate(u['cq']):
                ln = [len(o.strip()) for o in c['o']]
                if any(o.strip().lower() in ('да', 'нет') for o in c['o']) and max(ln) > min(ln): out.append(f"u-{u['id']} cq[{i}]: a bare «да» / «нет» next to a longer option")
                if min(ln) * 2 < max(ln): out.append(f"u-{u['id']} cq[{i}]: one option is twice as long as the other")
                # the Russian question speaks about the same person as the English sentence: not «I gave up. Он…» (#87)
                en = re.match(r"([A-Za-z]+)\b[^А-Яа-яЁё«]*[.!?]\s+([А-Яа-яЁё]+)", c['q'])
                if en and en.group(2).lower() in RU_SUBJ and en.group(1).lower() in EN_SUBJ and EN_SUBJ[en.group(1).lower()] != en.group(2).lower():
                    out.append(f"u-{u['id']} cq[{i}]: «{en.group(1)}» in English, «{en.group(2)}» in the question")
    # 132: prepositions are separate short chips, not one glued line (#107)
    sw132 = next(u['sw'] for u in json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8')) if u['id'] == '132')
    if len(sw132) < 2 or any('·' in s or len(s) > 30 for s in sw132): out.append(f'u-132 sw: glued chips {sw132}')
    # hint chips explain in Russian: no English glosses like «discuss (no prep)» or «have (action)» (#117)
    for u in json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8')):
        for s in u['sw']:
            if re.search(r'\(no [a-z]|\bprep\b|\((?:action|number|meaning)\)|\bpossession\b|\bappointments\b', s): out.append(f"u-{u['id']} sw: English gloss «{s}»")
    return out

PHRASAL = {str(n) for n in range(137, 146)}
EN_SUBJ = {'i': 'я', 'you': 'ты', 'he': 'он', 'she': 'она', 'we': 'мы', 'they': 'они'}
RU_SUBJ = set(EN_SUBJ.values())

# questions that still repeat a sentence of their lesson: they wait for the next «Теория» round (#92). Don't add to this list.
REPEAT_OK = {'60:0', '89:1', '102:1', '115:1'}

# unit → a mark of each half of its title; each half must be asked by its own question (#87)
HALVES = {'12': (r'начала|since', r'how long'), '25': (r'будущее|will', r'\bif\b'), '40': (r'знал|\bif\b', r'\bwish\b'),
          '51': (r'\bdid\b', r'think so'), '121': (r'\bon\b.*\bat\b', r'\bin\b'), '122': (r'on time', r'in the end'),
          '123': (r'\bon\b', r'\bat\b')}
def norm(s): return re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9 ]', '', s.replace('**', '').lower().replace("'", ''))).strip()

async def main():
    errs = cq_audit()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        await ctx.route(lambda u: 'fonts.g' in u, lambda r: r.abort())
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and '404' not in m.text and 'ERR_FAILED' not in m.text else None)

        # 1. Zero duplicate prompts across PRE, WEX, and ls-check + zero answer leaks in WEX Step 2
        check_uids = ['1', '10', '12', '23', '38', '41', '55', '61', '89', '109', '111', '137']
        for uid in check_uids:
            await pg.goto(APP + f'#u-{uid}')
            await pg.wait_for_selector('.lsn')
            info = await pg.evaluate("""() => {
              const norm = s => (s || '').replace(/\\s+/g, ' ').trim().toLowerCase();
              const pre = [...document.querySelectorAll('.pre-q .ls-q-f')].map(e => norm(e.textContent));
              const wex = [...document.querySelectorAll('#ls-work .we .we-t')].map(e => norm(e.textContent));
              const chk = [...document.querySelectorAll('#ls-check .lc .lc-q')].map(e => norm(e.textContent));
              const all = [...pre, ...wex, ...chk].filter(Boolean);
              const dups = all.length - new Set(all).size;
              const s2 = document.querySelector('#ls-work .we[data-we="1"]');
              const hint = s2 ? (s2.querySelector('.we-r')?.textContent || '') : '';
              const opts = s2 ? [...s2.querySelectorAll('[data-wo]')].map(b => b.textContent.trim()) : [];
              const mxR = document.querySelectorAll('#ls-mist .mx-r').length;
              const mxSpk = document.querySelectorAll('#ls-mist .mx-r .spk').length;
              const tocN = document.querySelectorAll('.ls-toc a').length;
              const secN = document.querySelectorAll('.ls-sec .ls-k i').length;
              return {dups, pre: pre.length, wex: wex.length, chk: chk.length, hint, opts, mxR, mxSpk, tocN, secN};
            }""")
            assert info['dups'] == 0, f"u-{uid}: duplicate prompts found ({info})"
            assert info['mxR'] == info['mxSpk'] and info['mxR'] > 0, f"u-{uid}: mistake audio buttons mismatch ({info})"
            assert info['tocN'] == info['secN'], f"u-{uid}: TOC count != section count ({info})"
            assert '→' not in info['hint'] or len(info['hint']) > 10, f"u-{uid}: empty hint"
            # Verify none of the explicit choice options appear verbatim as answer after arrow/colon in hint
            assert not re.search(r'→\s*[a-zA-Z\']+\.?$', info['hint']), f"u-{uid}: hint ends with English answer leak: {info['hint']}"
        print('1. Dedup, hint-safety, mistake audio, TOC match: OK across', len(check_uids), 'units')

        # 2. Formula chips split subject & aux cleanly on Unit 1; smart legend hides unused swatches on Unit 12
        await pg.goto(APP + '#u-1')
        await pg.wait_for_selector('#ls-form')
        f1 = await pg.evaluate("""() => ({
          firstS: document.querySelector('#ls-form .fx .fx-s')?.textContent?.trim(),
          firstA: document.querySelector('#ls-form .fx .fx-a')?.textContent?.trim(),
          rel: document.querySelectorAll('.ls-rel a.chip').length
        })""")
        assert f1['firstS'] == 'I' and f1['firstA'] == 'am', f"Unit 1 formula split broken: {f1}"
        assert f1['rel'] >= 2, f"Unit 1 should show duel + tense-map cross-links: {f1}"
        await pg.goto(APP + '#u-12')
        await pg.wait_for_selector('#ls-form')
        has_v_leg = await pg.evaluate("() => !!document.querySelector('#ls-form .fx-leg .fx-v')")
        assert not has_v_leg, "Unit 12 formula legend should hide unused verb-form swatch"
        print('2. Formula chips, smart legend, cross-links: OK')

        # 3. 'Пойми смысл': audio BEFORE answering, Russian meaning labels on 38 & 89, skip English-only 48 & 142
        await pg.goto(APP + '#u-10')
        await pg.wait_for_selector('#ls-mean')
        m10 = await pg.evaluate("""() => ({
          items: document.querySelectorAll('#ls-mean .mi').length,
          spks: document.querySelectorAll('#ls-mean .mi-s .spk').length
        })""")
        assert m10['items'] >= 4 and m10['items'] == m10['spks'], f"Unit 10 meaning audio missing before answer: {m10}"
        for uid, expected in [('38', ['Реально', 'Нереально']), ('89', ['Два', 'Больше двух'])]:
            await pg.goto(APP + f'#u-{uid}')
            await pg.wait_for_selector('#ls-mean')
            lbls = await pg.eval_on_selector_all('#ls-mean .mi[data-mi="0"] [data-mk]', 'els => els.map(e => e.textContent.trim())')
            assert lbls == expected, f"u-{uid} meaning labels wrong: got {lbls}, expected {expected}"
        for uid in ['48', '142']:
            await pg.goto(APP + f'#u-{uid}')
            await pg.wait_for_selector('.lsn')
            assert await pg.query_selector('#ls-mean') is None, f"u-{uid} should not generate English-giveaway meaning quiz"
        print('3. Meaning audio & Russian labels: OK')

        # 4. #ruT preserves answers & CTA; switching Урок <-> Шпаргалка preserves .pr-cta AND Plan #plTh
        await pg.goto(APP + '#u-1')
        await pg.wait_for_selector('#ruT')
        await pg.click('.ccq[data-q="0"] button[data-o="1"]')
        await pg.fill('#seIn', 'Мой черновик объяснения')
        await pg.click('#ruT')
        st = await pg.evaluate("""() => ({
          hideRu: document.body.classList.contains('hide-ru'),
          ccqVisible: !document.querySelector('.ccq[data-q="0"] .ccq-f').hidden,
          draft: document.getElementById('seIn').value,
          cta: !!document.getElementById('toCards')
        })""")
        assert st['hideRu'] and st['ccqVisible'] and st['draft'] == 'Мой черновик объяснения' and st['cta'], f"#ruT lost state: {st}"
        await pg.click('#ruT')  # restore
        await pg.click('[data-lm="sum"]')
        await pg.wait_for_selector('#ls-sum')
        assert await pg.query_selector('#toCards') is not None, "Switching to Шпаргалка erased .pr-cta (#toCards)!"
        assert await pg.query_selector('#ruT') is None, "Шпаргалка should hide irrelevant #ruT button"
        await pg.click('[data-lm="full"]')
        await pg.wait_for_selector('#ls-sit')
        assert await pg.query_selector('#toCards') is not None, "Switching back to Урок erased .pr-cta (#toCards)!"
        print('4. #ruT in-place toggle & mode switch CTA preservation: OK')

        # 5. Diagram coverage >= 115 units (a scheme is shown only where it fits the unit)
        diag_n = 0
        for uid in [str(i) for i in range(1, 146)] + ['a' + str(i) for i in range(1, 8)]:
            await pg.evaluate("h => { location.hash = h; }", '#u-' + uid)
            await pg.wait_for_selector('.lsn')
            if await pg.query_selector('.lsn .dg'):
                diag_n += 1
        assert diag_n >= 115, f"Expected >=115 units with diagrams, got {diag_n}"
        print(f'5. Diagram coverage: {diag_n}/152 units: OK')

        # 5b. Daily Plan theory step: switching Шпаргалка <-> Урок and toggling #ruT preserves .pl-th and #plTh
        await pg.goto(APP + '#plan')
        await pg.wait_for_selector('[data-run]')
        th_btn = await pg.evaluate("""() => {
          const rows = [...document.querySelectorAll('.pl-s')];
          const idx = rows.findIndex(r => /Теория|Новая тема|Урок/i.test(r.textContent));
          return idx;
        }""")
        if th_btn >= 0:
            await pg.click(f'.pl-s >> nth={th_btn} >> button[data-run]')
            await pg.wait_for_selector('#plTh',state='attached')
            await pg.click('#lsX')  # the plan opens the lesson step by step
            await pg.click('[data-lm="sum"]')
            await pg.wait_for_selector('#ls-sum')
            assert await pg.query_selector('#plTh') is not None, "Plan #plTh erased on switch to Шпаргалка!"
            assert await pg.query_selector('.pl-th') is not None, "Plan .pl-th erased on switch to Шпаргалка!"
            await pg.click('[data-lm="full"]')
            await pg.wait_for_selector('#ls-sit')
            await pg.click('#ruT')
            assert await pg.query_selector('#plTh') is not None, "Plan #plTh erased on #ruT!"
            await pg.click('#ruT')
            print('5b. Daily Plan theory mode/translation preservation: OK')

        # 6. Rule drawer: diagram + formula chips + signal words + working 'Открыть урок целиком' from same unit's Cards tab
        await pg.goto(APP + '#u-41')
        await pg.wait_for_selector('.tabs')
        await pg.click('.tabs button[data-t="cards"]')
        await pg.wait_for_selector('.fc')
        c = await pg.evaluate('window.__eguCur()')
        if c['y'] == 'c':
            await pg.click(f'.opt[data-o="{c["k"]}"]')
        else:
            await pg.click('#flip')
        await pg.wait_for_selector('.rl-b')
        await pg.click('.rl-b')
        await pg.wait_for_selector('#rdrawer:not([hidden])')
        rd = await pg.evaluate("""() => ({
          dg: !!document.querySelector('#rdrawer .rd-dg .dg'),
          fx: document.querySelectorAll('#rdrawer .rd-f .fx-row').length,
          sw: !!document.querySelector('#rdrawer .rd-sw'),
          ru: !!document.querySelector('#rdrawer .rd-ru'),
          ms: document.querySelectorAll('#rdrawer .rd-m .spk').length
        })""")
        assert rd['dg'] and rd['fx'] > 0 and rd['sw'] and rd['ru'] and rd['ms'] > 0, f"Rule drawer missing elements: {rd}"
        await pg.click('#rdrawer [data-rfull]')
        await pg.wait_for_selector('#ls-core')
        assert await pg.evaluate("document.getElementById('rdrawer').hidden"), "Rule drawer should close after opening full lesson"
        print('6. Rule drawer rich content & same-unit open-lesson button: OK')

        # 7. Site dynamic AI provider name (Gemini)
        pg2 = await ctx.new_page()
        pg2.on('pageerror', lambda e: errs.append('site:' + str(e)))
        await pg2.add_init_script("localStorage.setItem('egu5.aiprov','gemini');localStorage.setItem('egu5.apikey.gemini','AIzaTestKey12345');")
        await pg2.goto(SITE + '#u-1')
        await pg2.wait_for_selector('#seGo')
        se_txt = (await pg2.inner_text('#seGo')).strip()
        assert se_txt == 'Проверить с Gemini', f"Expected dynamic AI name 'Проверить с Gemini', got {se_txt!r}"
        print('7. Dynamic AI name on site:', se_txt, ': OK')

        await b.close()
    print('errors:', errs)

asyncio.run(main())
