"""Shared test settings. Tests open the built trainer: run tools/build.py first (run_all.py does it)."""
import os, shutil
APP = 'http://127.0.0.1:8766/index.html'   # dist/app
SITE = 'http://127.0.0.1:8767/'            # dist/site
# Use system Chrome when present (Linux CI), otherwise Playwright's own Chromium (`playwright install chromium`).
CHROME = next((p for p in ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'] if os.path.exists(p)), None)
