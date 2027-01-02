import os, sys, re, json, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from common import CHROME, APP, SITE, ls_answer, step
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
    # signal words are separate short chips, not one glued line (#107); «Continuous:» names the group after it
    for u in json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8')):
        if any('·' in s or len(s) > 30 for s in u['sw']) or u['sw'] and (len(u['sw']) < 2 or u['sw'][-1].endswith(':')): out.append(f"u-{u['id']} sw: glued chips {u['sw']}")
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

async def lesson_at(b, url, uid, key, errs, js=''):
    """A lesson that goes on from the step `key`, in a browser of its own."""
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    seed = json.dumps({'c': {}, 'ut': {}, 'us': {}, 'vb': {}, 'vts': 0, 'm': {'ts': 1, 'days': {}, 'lsPos': {uid + ':k': key}}})
    await ctx.add_init_script("if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1'," + json.dumps(seed) + ");" + js)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(f'u-{uid}: {e}'))
    await pg.goto(url + '#u-' + uid)
    await pg.click('#lsGo')
    return pg

async def main():
    errs = cq_audit()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        await ctx.route(lambda u: 'fonts.g' in u, lambda r: r.abort())
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and '404' not in m.text and 'ERR_FAILED' not in m.text else None)

        # 1. No task is asked twice in one lesson, a hint never gives the answer away, every mistake can be listened to
        check_uids = ['1', '10', '12', '23', '38', '41', '55', '61', '89', '109', '111', '137']
        await pg.goto(APP + '#u-1')
        await pg.wait_for_selector('#lsGo')
        for uid in check_uids:
            q = [x['c'] | {'key': x['key']} for x in await pg.evaluate('id => window.__eguLesson(id)', uid) if x['k'] == 'q']
            ask = [re.sub(r'\s+', ' ', x['f'] + ' ' + (x['ru'] if not x['key'].startswith('slip') else ' '.join(x['o']))).strip().lower() for x in q]
            assert len(ask) == len(set(ask)), f"u-{uid}: a task is asked twice: {sorted(a for a in ask if ask.count(a) > 1)[:2]}"
            for x in q:
                if x['hint']:
                    assert len(x['hint']) > 10 and not re.search(r'→\s*[a-zA-Z\']+\.?$', x['hint']), f"u-{uid}: the hint ends with the answer: {x['hint']}"
            await pg.evaluate("h => { location.hash = '#home'; location.hash = h; }", '#u-' + uid)
            await pg.wait_for_selector('#lesson')
            await pg.click('[data-lm="sum"]')
            await pg.wait_for_selector('#rule')
            m = await pg.evaluate("() => [document.querySelectorAll('#ls-mist .mx-i').length, document.querySelectorAll('#ls-mist .mx-i .spk').length]")
            assert m[0] == m[1] and m[0] > 0, f"u-{uid}: mistakes without a sound button {m}"
        print('1. No task twice, hint safety, mistake audio: OK across', len(check_uids), 'units')

        # 2. Formula chips split subject & aux cleanly on Unit 1; the legend hides unused swatches on Unit 12
        async def rule(uid):
            await pg.evaluate("h => { location.hash = '#home'; location.hash = h; }", '#u-' + uid)
            await pg.wait_for_selector('#lesson')
            await pg.click('[data-lm="sum"]')
            await pg.wait_for_selector('#ls-form')
        await rule('1')
        f1 = await pg.evaluate("""() => ({
          firstS: document.querySelector('#ls-form .fx .fx-s')?.textContent?.trim(),
          firstA: document.querySelector('#ls-form .fx .fx-a')?.textContent?.trim(),
          rel: document.querySelectorAll('.ls-rel a.chip').length
        })""")
        assert f1['firstS'] == 'I' and f1['firstA'] == 'am', f"Unit 1 formula split broken: {f1}"
        assert f1['rel'] >= 2, f"Unit 1 should show duel + tense-map cross-links: {f1}"
        await rule('12')
        has_v_leg = await pg.evaluate("() => !!document.querySelector('#ls-form .fx-leg .fx-v')")
        assert not has_v_leg, "Unit 12 formula legend should hide unused verb-form swatch"
        print('2. Formula chips, smart legend, cross-links: OK')

        # 3. «Что это значит?»: the sentence can be heard BEFORE the answer, Russian labels on 38 & 89, no questions where the English gives the answer away (48, 142)
        mean = {u: [x['c'] for x in await pg.evaluate('id => window.__eguLesson(id)', u) if x['key'].startswith('mean')] for u in ('10', '38', '89', '48', '142')}
        assert len(mean['10']) >= 4, f"Unit 10: meaning questions {mean['10']}"
        for uid, expected in (('38', ['Реально', 'Нереально']), ('89', ['Два', 'Больше двух'])):
            assert mean[uid] and mean[uid][0]['o'] == expected, f"u-{uid} meaning labels wrong: got {mean[uid][:1]}, expected {expected}"
        assert not mean['48'] and not mean['142'], 'u-48 and u-142 should have no meaning questions'
        last = await pg.evaluate("() => { const S = window.__eguLesson('10'); return S[S.findIndex(s => s.key === 'mean0') - 1].key; }")
        pg3 = await lesson_at(b, APP, '10', last, errs)
        if (await pg3.evaluate('window.__eguLs()'))['k'] == 'q':
            await ls_answer(pg3)
        await pg3.click('#lsNx')
        assert (await pg3.evaluate('window.__eguLs()'))['key'] == 'mean0' and await pg3.query_selector('.fr .spk'), 'u-10: no sound button before the answer'
        print('3. Meaning audio & Russian labels: OK')

        # 4. «Без перевода» keeps what is open; the main button stays on the rule page and on the start of the lesson
        await rule('1')
        await pg.click('.ac >> nth=1')
        await pg.click('#ruT')
        st = await pg.evaluate("() => ({hide: document.body.classList.contains('hide-ru'), open: document.querySelectorAll('.ac')[1].open, main: document.querySelectorAll('#rule .btn.pri').length})")
        assert st == {'hide': True, 'open': True, 'main': 1}, f"#ruT lost state: {st}"
        await pg.click('#ruT')  # restore
        assert not await pg.evaluate("document.body.classList.contains('hide-ru')"), 'the translation does not come back'
        await pg.click('.rl .ls-go')
        await pg.wait_for_selector('#lesson')
        assert await pg.query_selector('#lsGo') is not None, 'the start of the lesson has no main button'
        print('4. Translation switch in place, main buttons: OK')

        # 5. The window with the rule, opened from a card: the same sections, in the same look; «Вся тема» leads to the topic
        await pg.evaluate("location.hash = '#u-41'")
        await step(pg, 'cards')
        await pg.wait_for_selector('.fc')
        c = await pg.evaluate('window.__eguCur()')
        if c['y'] == 'c':   # a mistake: the link to the rule stands where it is needed
            await pg.click(f'.opt[data-o="{(c["k"] + 1) % len(c["o"])}"]')
        else:
            await pg.click('#flip')
        await pg.wait_for_selector('.rl-b')
        await pg.click('.rl-b')
        await pg.wait_for_selector('#rdrawer:not([hidden])')
        rd = await pg.evaluate("""() => { const q = s => document.querySelectorAll('#rdrawer ' + s).length;
          return {dg: q('.dgw'), fx: q('[data-s=form] .fx-row'), cases: q('.ac'), sw: q('[data-s=sw]'), ru: q('[data-s=ru]'), ms: q('[data-s=mist] .spk')}; }""")
        assert all(rd.values()), f"Rule window: something is missing {rd}"
        await pg.click('#rdrawer [data-rfull]')
        await pg.wait_for_selector('#lesson, #rule')
        assert await pg.evaluate("document.getElementById('rdrawer').hidden"), 'The rule window should close after «Вся тема»'
        print('5. The rule window and the way to the topic: OK')

        # 6. The site names the AI that checks the explanation (Gemini)
        k = await pg.evaluate("() => { const S = window.__eguLesson('1'); return S[S.length - 2].key; }")
        pg2 = await lesson_at(b, SITE, '1', k, errs, "localStorage.setItem('egu5.aiprov','gemini');localStorage.setItem('egu5.apikey.gemini','AIzaTestKey12345');")
        await ls_answer(pg2); await pg2.click('#lsNx')
        await pg2.click('#ls-self summary')
        se_txt = (await pg2.inner_text('#seGo')).strip()
        assert se_txt == 'Проверить с Gemini', f"Expected dynamic AI name 'Проверить с Gemini', got {se_txt!r}"
        print('6. Dynamic AI name on site:', se_txt, ': OK')

        await b.close()
    print('errors:', errs)

asyncio.run(main())
