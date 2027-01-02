# AGENTS.md — rules for every AI working on this repo (Claude, Gemini / Antigravity, others)

Read this file completely before changing anything. It is the single source of truth about how the
project is built. `CLAUDE.md` and `GEMINI.md` only point here.

## 1. What this is

**Grammar in Use · тренажёр** — a personal English-grammar trainer built on the structure of
*English Grammar in Use* (5th ed., R. Murphy): 145 units + 7 appendices, ~2 700 cards, recorded audio,
spaced repetition (FSRS-6), a daily plan, lessons, tests, «Не путай!» (confusable pairs), tense map,
glossary, AI feedback.

The learner: Russian-speaking medical student in Almaty, English A2–B1, uses a MacBook (M1) and an iPhone.

Two runtimes are built from the **same code**:

| Runtime | Where | Detected by | Notes |
|---|---|---|---|
| Claude artifact | claude.ai (artifact slug `a41d60bc-a244-4796-9978-ec2bf1048a23`) | `window.claude` | capabilities: db (sync), tts, sample (AI), dictation, user, ui. **No file downloads**, no service worker. |
| Website / PWA | Cloudflare Pages (or any static host) | `window.EGU_SITE===1` (injected by the build) | service worker + offline audio, user's own AI key (Anthropic / Gemini / OpenAI / OpenRouter, called directly from the browser), GitHub Gist sync, file backup. |

Every change must keep **both** working. Code paths that only make sense on one side check `window.EGU_SITE`
or the presence of `window.claude`.

## 2. Non-negotiable content rules

- **UI language is Russian** (the master), addressing the learner with «ты». Short, friendly, concrete. No English UI text
  except the grammar itself.
- **Kazakh version** (`kk.html`, switch «Қаз / Рус»): never written in `src/`. A Russian phrase has its Kazakh pair in `content/kk/`
  (`= русская` / `> қазақша`), the build swaps them. Changed or added a Russian phrase of the interface, or of a unit that has a file in
  `content/kk/units/`? Change its pair in the same PR: `kk_test` fails and names the phrase. Relaxed spoken Kazakh with «сен», compared with
  Kazakh and not with Russian: read `content/kk/README.md` first. In code: `KKL` / `window.EGU_KK` = the Kazakh page.
- **All explanations and example sentences are original.** Never copy wording, examples or characters from
  the Murphy book (or any book). Structure (unit numbers, topics, lettered sections) may follow the book.
- Examples are natural modern English; some from student / medical / IT life, Almaty context welcome.
- Highlight the target structure in examples with `**bold**` (rendered as a yellow highlighter).
- Every new English sentence the app can speak should get a recording (see §7); until then it falls back to
  Claude TTS / the system voice.
- The user's API keys and tokens live **only** in `localStorage` (`egu5.apikey*`, `egu5.gist`) and must never
  appear in the progress export, in sync documents or in logs.

## 3. Repository map

```
AGENTS.md  README.md (for the human, Russian)  CHANGELOG.md  CLAUDE.md  GEMINI.md
src/
  index.html        page template: markup + placeholders <!-- @css X -->, <!-- @pre X -->, <!-- @main -->
  css/*.css         styles, inlined in file order of the template (00-tokens = colours/theme variables)
  js/pre/*.js       tiny independent scripts that run before the app (a11y, keyboard fit, reduced motion)
  js/NN-*.js        the app, split into modules; ORDER.txt lists the load order (see §4)
  js/29-extra-data.js, js/29b-situations-data.js, js/29c-med-data.js   GENERATED from content/ by tools/extra_parse.py — do not edit by hand
data/units.json     all units, lessons, the check of every part and cards (master copy — edit here; the check `q`: §7)
data/verbs.json     irregular verbs
audio/*.mp3, audio/index.json   recorded phrases (Kokoro voice «Heart»), packed per unit; `lNN` = small packs of sentences added to the lessons later
content/twins*.txt  «twins» of cards; the build turns them into data/twins.json (tools/twins_parse.py, not kept in git)
content/duels.txt, content/tenses.txt, content/situations.txt, content/med.txt, content/hear.txt   source text for «Не путай!», the tense map, «Ситуация дня», medical scenarios, «Слышу сокращения»
content/kk/         Kazakh phrases, one pair = one Russian phrase (README.md inside: style, terms, workflow); tools/kk.py puts them into the build
static/             icons, favicon, service-worker template, _headers (site only)
tools/build.py      builds dist/app and dist/site (stdlib only)
tools/extra_parse.py  content/*.txt -> src/js/29-extra-data.js
tools/audio/        audio pipeline (missing.py works anywhere; recording needs the Kokoro model)
tests/              Playwright end-to-end tests; run_all.py runs them
dist/               build output — never edit, never commit
```

## 4. How the JavaScript is organised (read before touching JS)

- No framework, no npm, no bundler. Plain browser JavaScript (ES2020), one page.
- `tools/build.py` concatenates the files listed in `src/js/ORDER.txt` into **one** `<script>{ … }</script>`
  block. So all modules share **one scope**: anything declared at the top level of any module (function,
  `const`, `let`) is visible in every other module. Function declarations are hoisted across modules.
- Therefore: **no `import`/`export`**, and **top-level names must be unique across all modules**
  (search the whole `src/js` folder before adding a name).
- Order matters only for top-level code that runs immediately (`const X=…` computed from another const,
  `document.addEventListener` registration order). `99-boot.js` must stay last: it loads data and calls `go()`.
- A new module: create `src/js/NN-name.js`, add it to `ORDER.txt` before `99-boot.js`. The build refuses to
  run if a file is not listed.
- Module guide (where to look):
  `01-helpers` ($, esc, md, plural, today, IC icons) · `02-storage-srs` (P state, persistence, sync, schedule) · `02b-merge` (joining progress of two devices — read its header before touching sync) ·
  `03-answer-check` (judge, typo/alt answers) · `03b-diagnose` (`dgWhy`: names a mistake without AI; rules are contrastive and never tell the answer) · `04-speech` (recorded audio, say(), TTS, dictation) ·
  `05-router` (parseHash, go, render, stopAll) · `06-home-units` · `06b-topic-steps` (the five steps of a topic `STG`, their start cards, what comes next `stgNext`, the common end of a step `finHTML`) ·
  `07-diagrams` (the picture of a rule: `UNIT_DIAG` topic → picture, `DIAGS` the pictures, made of four kinds: a drawing `dgSvg`, cards `dgCards`, rows `dgList`, a sentence from blocks `dgSay`) ·
  `08-lesson` (the text engine `rich`, the blocks of theory: formula, comparison, a list of words `wordRows`, examples, «Сравни с русским» `ruPairs`, mistakes; the start of a lesson, the rule on one page) · `08b-lesson-steps` (the lesson by steps: `lsScreens`, `lsPages`, tasks, the contents) ·
  `09-card-session` (renderSession, gradeCard, backHTML) · `10-generated-items` (cloze/tiles from examples) ·
  `11-quiz` (the test of a topic `unitQuiz`: second sentences of its cards, never the sentences just answered) · `12-listen` («Аудио»: one phrase at a time, three modes: shadowing, dictation, oral) · `13-verbs` · `14-tiles-placement` (diagnostic) ·
  `15-fsrs-explain-pretest` · `16-progress-page` · `17-understand-worked-self` · `18-review-test-search-prefs` ·
  `19-site` (site-only: AI providers, gist, offline) · `20-audio-review` · `21-weak-spots` · `22-speak` ·
  `23-mastery` (учу → закреплено → освоено, delayed checks; rules in its header) · `24-plan` · `30-duels` · `31-tense-map` · `32-blitz` · `33-verb-groups` · `34-glossary` ·
  `35-palette-header` · `36-undo-slow` · `37-streak-goal` · `38-rule-drawer` · `39-record-yourself` · `40-say-right` · `41-separators` · `42-situation` («Ситуация дня», data in
  `content/situations.txt`) · `43-med` (`#med`, medical scenarios: cards `med:<scenario>:<N>` from `content/med.txt`,
  `u` = the rule's unit, so they sync with that unit's doc but stay out of its lesson) ·
  `44-twins` («близнецы»: a repeated card shows another sentence, data in `content/twins*.txt`) ·
  `45-talk` (`#talk`: task for a voice talk in the Claude app, its report → cards from own mistakes, `myAdd` in 21) ·
  `46-blocks` (`#blocks`: speech blocks, data in `content/blocks.txt`, parser `tools/blocks_parse.py`; state `P.m.bl`) ·
  `47-shell` (menu, home page, «Говорить», practice screen, the gap that fills itself) ·
  `48-steps` (verdict sheet, map of 145 topics, «Покрути время») · `49-dict-online` (voice of the dictionary, translation of sentences) · `49-dict` (dictionary: hold any word,
  the card, search page; words in `content/dict/`, format and licences in its README) · `50-typing` (Russian keyboard layout, irregular verb forms in the answer) · `51-hear` (`#hear`: what hides in 's / 'd / 'll by ear, data in `content/hear.txt`; state `P.m.hr`) · `52-scene` (the window on the mountains: the sky by the clock and the season, the trail = the plan) · `99-boot`.
- Global state you will meet: `P` (all progress), `U` (units array), `UB` (units by id), `CARD` (cards by id),
  `VIEW` (route), `SESS` (card session), `QZ` (quiz), `SH` (listening), `VT` (verbs drill), `BZ` (blitz),
  `GD` (glossary drill), `PLC` (plan runner), `SMP` (AI access).
- Progress model `P`: `c{cardId:[due,ivl,ease,reps,lapses,lastDay,S,D]}` (FSRS-6), `us{unitId:{on,kn,sd,e,…}}` (`th`, `li`, `wr` = the day the lesson, «Аудио» and an answer without a check
  were done; the place in an unfinished lesson = `m.lsPos[unitId+':k']`, the key of the step, its answers = `m.lsPos[unitId+':r']`),
  (`md` evidence log and `mc` delayed check: see `23-mastery.js`), `ut{unitId:ts}`, `vb{verb:[ok,miss,box,due]}`, `m{…settings, days{YYYY-MM-DD:{n,nw,q,a,w,l}}, plan, mx, du, gl, …}`.
  Saved to `localStorage['egu5.progress.v1']`; in Claude also to the `db` capability as docs `meta`, `verbs`,
  `u-<unitId>` (`buildDoc` stores every `P.c` entry whose card belongs to that unit).
- Card types `c.y`: `q` question (self-graded), `g` gap fill, `c` choice, `t` translate, `e` find the error,
  `b` build the sentence from tiles. Generated cards have `gen:1` (ids `x…`, `b…`), duel items `d:…`,
  tense items `tn:…`, medical scenario cards `med:…`, twins as tasks of a check `w:<card>:<n>` (never scheduled: use `parentOf(id)`). Never change existing card ids — progress is keyed by them.
- Rendering: views build HTML strings and set `innerHTML`; always escape user/content text with `esc()` or
  `md()` (md also escapes). Keyboard: Enter/Space = button with `data-primary`, digits = options.
- Test hooks: `window.__eguCur()` (current card/quiz item), `window.__eguStats()`, `window.__eguLs()` (the step of the lesson on the screen), `window.__eguLesson(id)` (all steps of a lesson).
  Keep them. `tests/common.py` has `step(pg,'cards')` (a step of an open topic) and `ls_answer(pg,right)` (answers the task of a lesson).

- **Progress must never be lost.** Sync joins both sides (`applyRemote` in `02b-merge.js`), it never replaces a whole
  document. Automatic changes (building the plan) use `touchAuto()`, not `touchMeta()`. A new field in `P.m` that is a list,
  a counter or a record needs a rule in `mergeMeta`. Guarded by `tests/sync_merge_test.py`.

## 5. UI rules

- Mobile first: check at **390 px** width, then desktop (sidebar layout ≥1024 px). Light **and** dark theme
  (use the CSS variables from `00-tokens.css`, never hard-coded colours for text/backgrounds).
- Touch targets ≥ 44 px on touch screens; everything usable by keyboard; `aria-label` on icon buttons.
- The look is a system, its idea stands at the top of `00-tokens.css`: a quiet study room with a window on the mountains above Almaty.
  Surfaces: warm paper (`--bg`) → white card (`--card`, shadow `--e1`) → field on a card (`--soft`). `--e2` only for what floats (the menu, the plan over
  the window, sheets). Five corners: `--r0` tags, `--r1` chips and tiles, `--rb` buttons and answers, `--r2` cards, `--r3` the plan and sheets. Cobalt = action,
  highlighter yellow = the grammar itself and «you are here», green and red = only the verdict. English text is in Literata (`--fe`), Russian in Golos Text (`--fh`).
- **A kind of work has one hue and one icon everywhere** (plan, lists, page titles, quick jump): `KIND` and `tl()` in `47-shell.js`, `.k-*` in the tokens.
  Learning cobalt, review teal, checks violet, speaking terracotta, listening magenta, weak spots amber, settings grey. A new page or step takes one of
  these kinds; do not invent a colour. **A status of a topic has one colour everywhere** too: `mapCls()` → `m y l k n` (map, list, ring, chip).
- The picture (`52-scene.js`) stands only where the learner chooses or rests: the home page and the end of a step. Never beside a lesson, a card or a
  test: a picture next to what one learns makes it harder to remember. It is not decoration: the trail is the plan of the day. Guarded by `tests/scene_test.py`.
- One main button (`.btn.pri`) a screen; inside a lesson only «Дальше» is filled. One of several = `.seg` (a track with a white thumb), several of many = `.chip`,
  on / off = a `.tgl` row. The main card of a page = `.mc`, its button `.btn.pri.big` is as wide as the card on a phone.
- **A topic is the same road everywhere**: five steps «Урок → Карточки → Тест → Аудио → Речь» (`STG`). Every step begins with one card (what it is, how long, one button) and
  ends with one card (`finHTML`: a ring, one line, one main button that names the next step, everything else folded in `more()`). A new topic opens as the start of its lesson, a read one as the rule on one page.
- **A lesson has the same five parts in the same order**: Ситуация → Правило → Подробно → Практика → Итог (`LCH`). One thought or one task on the screen, no scrolling on a phone: a long part is read in
  two or three looks (`lsPages`), nothing of it is lost. After every part stands its check (`q`); its sentence is not shown before it. «Практика» goes from easy to hard: frequent slips → a worked example → the same with a hint → without one (typed);
  a check that went wrong comes back once more at its end (`r.<key>`, at most 3). «Ещё N» hides only what really does not fit (`lsFill`).
- **The step «Суть» = one sentence and one picture** (`07-diagrams.js`). The picture shows the contrast on short sentences, its yellow marks the form; its sentences are its own: not those of the key sentence, of a check or a card (guarded by `lesson_test.py`). A word in it is at least 12 px on a phone.
- A formula speaks with boxes: grey = these very words, yellow = what changes, a frame = a place for a word of one's own; an example or the meaning stands under the pattern (`fmlRow`). «A или B», never «A vs B».
- Every trainer has the same frame: the cross `FXX`, a bar and a counter in `.prog`, the verdict in one sheet (`sheetWrap`). `focusExit()` lists the exits.
- After the answer the largest text on the screen is the right English sentence: a gap fills itself (`gapFill`), «Найди ошибку» is mended in its place (`mendE`).
- On / off outside the settings = `.chip.ck` (an outline, or a tint with a tick); a white field means only «one of several». Yellow also marks the grammar in
  formulas; cobalt is only for what can be pressed. Every English string carries `lang="en"`, that gives it Literata.
- Text from the data goes to the screen through `md()` or `nbs(esc())`: a line then never starts with «/» or «—», never ends with «в», «и», «не», and «V-ing»
  stays whole. These are non-breaking spaces; `tests/common.py` turns them back into plain ones when a test reads the screen.
- Four places (`PLACES` in `47-shell.js`): a new page goes into one of them. While a card is on the screen (`body.focus`) only the task is shown. Don't add
  UI libraries or new web fonts (the two fonts are in `static/fonts`). A label never breaks inside a word or leaves its box: `tests/layout_test.py` measures
  it on 320–1280 px. No external scripts/CDNs.
- Don't add features that bypass learning (e.g. showing the answer before trying). Pedagogy: retrieval
  practice, spacing, interleaving, immediate specific feedback, production (typing/speaking) over recognition.

## 6. Workflow (both AIs, every session)

1. `git pull` — always start from the latest version.
   **Never push to `main` directly** (it deploys the site). Work on a branch and open a pull request:
   `git checkout -b <short-name>` … `git push -u origin <short-name>` … open a PR. The AI team reviews it
   (tests + the other AI) and the owner merges. Only the automated team may merge its own `ai/*` PRs.
2. Read `AGENTS.md` and the top of `CHANGELOG.md`.
3. Make focused changes in `src/`, `data/`, `content/` (never in `dist/`).
4. `python3 tools/build.py --check` (bundle + JS syntax check).
5. `python3 tests/run_all.py` — all tests must pass (first time: `pip install playwright && playwright install chromium`).
   Add or update a test for any new behaviour. For visual changes, look at the page at 390 px, light and dark.
6. If you added English sentences: `python3 tools/audio/missing.py` and mention the result in CHANGELOG.
7. Add a dated entry at the top of `CHANGELOG.md` (what changed and why, in Russian, 2–6 lines).
8. Commit with a clear message, push the branch and open a pull request.

Never: commit `dist/`, keys or tokens; rewrite large parts "for style"; rename card ids or `localStorage`
keys; remove tests to make them pass; add a server component (the site is static by design — there is no
backend and no proxy; AI providers are called directly from the browser with the user's key).

## 7. Data and audio

- Edit lessons/cards in `data/units.json` directly (it is the master copy). One card or one section = one line: edit that line, keep the
  JSON shape; run the tests. A script that rewrote the file is followed by `python3 tools/units_fmt.py` (the build checks the layout).
- **The check of a part** (`p[i].q`) is written by hand: `{"e":2,"o":["wrong","wrong"]}` = the gap of example 2 · `{"s":["A sentence with the **answer**.","перевод"],"o":[…]}` = its own sentence ·
  `{"f":"Вопрос?","a":"ответ","o":[…],"x":"почему"}` = its own question. `"b":1` = put together from words (all answers have the same number of words), `"x"` = the reason of this very answer, always written (guarded by `lesson_test.py`).
  `"g"` of a unit = the card that is guessed before the rule (without it `pretestCard` chooses one).
  A wrong answer is a mistake people really make, and it must be wrong beyond doubt in this sentence with this translation, also in informal and American English. The sentence is not shown right before its check
  (`lsEx` hides it under «Ещё примеры»). Deleting or moving an example: look at `q.e`. Guarded by `tests/lesson_test.py`.
- Signal words (`sw`): one tag = one short item; an item that ends with «:» names the group after it (`["Continuous:","now",…,"Simple:","always",…]`).
- «Не путай!» and the tense map: edit `content/duels.txt` / `content/tenses.txt` (format in the files'
  first entries), then `python3 tools/extra_parse.py`, then build.
- Twins (`content/twins.txt`): one line = another sentence for an existing card, SAME rule and card type, own explanation,
  no sentence used twice. Write them by hand, unit by unit (do not generate them from lesson examples: that was tried, the
  same example fell on many cards). Then build (it checks the format), `tests/run_all.py twins_test`. In code use
  `sessCard(s,CARD[id])` / `twinOf(s,CARD[id])` for what the learner sees in a session, `CARD[id]` for scheduling.
- Audio lookup: key = FNV-1a 32-bit hash of the spoken text (bold markers and `(not …)/(BrE …)/(AmE …)`
  removed, whitespace collapsed) → `audio/index.json` `k[key]=[packIndex, byteOffset, byteLength, ms]`.
  `tools/audio/missing.py` lists phrases without a recording. Recording requires the Kokoro ONNX model and a
  Python 3.12 venv with misaki — this is done in Claude's workspace; Gemini should leave a note in CHANGELOG
  ("N phrases need audio") instead. A few phrases for many units go into small packs of their own (change `pack` in `missing.json`, a dozen
  phrases each): the phone loads a whole pack for one phrase, and git would store every old pack again.

## 8. The AI team (automation in GitHub)

Claude and Gemini work on this repo on their own every day (see `docs/TEAM.md` for the owner's view):
- `.github/workflows/team-rounds.yml` (15:07–21:30 Almaty, while the owner's Mac is on) — three rounds a day: theory, practice, interface.
  One run = one round: Claude examines today's material and researches → Gemini (Mac, `agy`; with `GEMINI_MAC` not `true` the API) argues →
  Claude decides by `tools/team/prompts/quality.md` → Claude builds → PR. `tools/team/rounds.py` picks the round.
- `.github/workflows/team-review.yml` — for every PR: tests, Gemini's review (and Claude's review for PRs that
  Claude did not write), then merge (both approve + tests pass), another fix round (max 3), or `needs-owner`.
- `.github/workflows/claude.yml` — the owner can write `@claude …` in any issue/PR.
- Labels: `idea`, `from-claude`, `from-gemini`, `from-owner` (owner's request, top priority), `ready`,
  `needs-owner`, `in-progress`, `ai`, `size-S/M/L`. The diary issue «📓 Дневник команды» gets a daily summary.
- Helper scripts in `tools/team/` do all GitHub operations; the models only read files and edit code.
  The team must not change `.github/` or `tools/team/` itself — such PRs always wait for the owner.
- `tools/team/mac.py` + `mac-ping.yml`: before a job for the owner's Mac the workflow checks that it is awake; no answer in 8 minutes, or no answer from Gemini on the Mac even after a retry → Gemini API / Claude alone.
- Pause: repository variable `TEAM_PAUSED=true`. No auto-merge: `TEAM_AUTOMERGE=false`.
- Gemini working interactively in Antigravity follows the same rules: branch + PR, never `main`.

## 9. Publishing

- **Website:** https://grammar-cg.pages.dev (every merge into `main` deploys it; each PR gets a preview link from Cloudflare) — Cloudflare Pages project `grammar-cg`, connected to the GitHub repo
  `dnmkhan/grammar-CG-` (private). Build command `python3 tools/build.py`,
  output directory `dist/site`. Every push to `main` deploys automatically.
- **Claude artifact:** published only from a Claude session with the artifact tools: build, then publish the
  changed files of `dist/app` to slug `a41d60bc-a244-4796-9978-ec2bf1048a23` (read the live version first and
  keep changes made elsewhere).
