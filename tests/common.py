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
