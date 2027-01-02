"""Shared test settings. Tests open the built trainer: run tools/build.py first (run_all.py does it)."""
import os, shutil
APP = 'http://127.0.0.1:8766/index.html'   # dist/app
SITE = 'http://127.0.0.1:8767/'            # dist/site
# Use system Chrome when present (Linux CI), otherwise Playwright's own Chromium (`playwright install chromium`).
CHROME = next((p for p in ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'] if os.path.exists(p)), None)

# On the screen some spaces do not break a line («в прошлом», «am / is»: typ() in 01-helpers.js). A test compares the text with the data, where a space is a space.
from playwright.async_api import ElementHandle, Locator, Page
def _plain_spaces(cls, name):
    read = getattr(cls, name)
    async def f(self, *a, **k):
        t = await read(self, *a, **k)
        return t.replace('\u00a0', ' ') if t else t
    setattr(cls, name, f)
for _c in (Page, Locator, ElementHandle):
    for _n in ('inner_text', 'text_content'): _plain_spaces(_c, _n)

async def step(pg, t, start=True):
    """A step of an open topic («Урок», «Карточки», «Тест», «Аудио», «Речь»): its place in the line of five, then the button of its start card."""
    await pg.wait_for_selector('.stp'); await pg.click(f'.stp button[data-t="{t}"]')
    if start: await pg.click('#stGo')

async def ls_answer(pg, right=True):
    """Answers the task of the lesson that is on the screen: by the options, by the words or by typing."""
    c = (await pg.evaluate('window.__eguLs()'))['c']
    if c.get('gt'):
        ws, used = c['a'][0].replace('*', '').split(), []
        if not right: ws = ws[:-1] + [next((w for w in c['gt'] if w not in ws), ws[0])] if len(c['gt']) > len(ws) else ws[::-1]
        for w in ws:
            i = next(i for i, x in enumerate(c['gt']) if x == w and i not in used); used.append(i); await pg.click(f'[data-gt="{i}"]')
        await pg.click('#lqChk')
    elif c['y'] == 'c': await pg.click(f'.opt[data-o="{c["k"] if right else (c["k"] + 1) % len(c["o"])}"]')
    else: await pg.fill('#lqIn', c['a'][0].replace('*', '') if right else 'wrong'); await pg.click('#lqChk')
    await pg.wait_for_selector('.fc.flipped')
