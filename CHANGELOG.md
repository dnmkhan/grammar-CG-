# CHANGELOG

Новые записи — сверху. Формат: `## ГГГГ-ММ-ДД — кратко`, затем 2–6 строк: что и зачем.

## 2026-12-18 — интерфейс (2): живая обратная связь, понятный прогресс, удобный список юнитов
- Карточки: верный ответ — зелёная вспышка, ошибка — лёгкое покачивание, короткая вибрация на Android
  (отключается в Настройках); серия «🔥 N подряд» с 3 верных ответов; плавная полоса прогресса;
  праздник с конфетти при результате от 90%.
- «Прогресс» для нового ученика: вместо нулей и пустых графиков — что здесь появится и кнопка «Начать план».
- «Юниты»: кнопка «Продолжить / Начать» сверху; фильтры в две прокручиваемые строки; на телефоне
  шире колонка с названием.

## 2026-12-18 — интерфейс: меньше лишнего, главное — сразу
- Главная: приветствие по времени суток, серия дней и дневная цель одной строкой; план дня теперь первым,
  диагностика — компактной подсказкой под ним (раньше две крупные карточки спорили за внимание).
- Страница юнита на телефоне: компактная шапка, кнопка «Добавить в повторение» меньше, панель урока в одну
  строку — урок начинается примерно на 170 px выше. Карточка плана на телефоне: кольцо рядом с текстом.

## 2026-12-17 — проверка работы Gemini по теории (Claude)
- «Разбор: как думать», шаг 2: подсказка всё ещё выдавала ответ, если он встречался частично
  («→ were able to / managed to», «→ do you speak»). Теперь отсекается любое слово ответа, которого нет в задании:
  0 утечек на 1 069 подсказках; новый `tests/hint_leak_test.py` проверяет все карточки.
- Схемы: «не could для одного случая» вместо «не could в утверждении», понятнее подписи у no и yet;
  схема убрана там, где она не про тему юнита (77, 78 — названия с the; 55 — want you to).

## 2026-12-17 — теория: эффективность обучения, +34 схемы, чистая практика и панель правил
- Убраны спойлеры в «Разбор: как думать» (шаг 2 раньше показывал готовый ответ в 83% карточек — теперь выводится только подсказка-рассуждение без ответа) и полностью устранены повторы одних и тех же вопросов между разминкой, разбором и «Проверь себя».
- Добавлены 34 новые наглядные SVG-схемы (`07-diagrams.js`) — покрытие юнитов схемами выросло с 52 до 122 из 152 (80%) без правки `units.json`.
- В «Пойми смысл» добавлена озвучка фраз до ответа, исправлены русские подписи значений и убраны тривиальные таблицы; в «Типичных ошибках» добавлена озвучка правильных фраз (546/547 уже записаны, новых фраз к записи нет).
- Переключение «Скрыть перевод» и «Урок ↔ Шпаргалка» больше не сбрасывает ответы и не стирает нижнюю панель перехода (включая кнопку «Готово, дальше →» в плане дня); прогресс чтения закреплён под оглавлением с автопрокруткой активного раздела, улучшены чипы формул, добавлены ссылки на «Не путай!» и карту времён, обновлена выезжающая панель «📖 Правило» (схема, чипы формул, подсказки, рабочий переход в урок) и динамическое имя ИИ-провайдера на сайте.
- Новый тест `tests/theory_quality_test.py` (все 15 тестов `run_all.py` зелёные).

## 2026-12-17 — теория: понятнее и точнее
- Экспертная вычитка теории: 57 формулировок переписаны — длинные правила разбиты на короткие предложения,
  убраны цепочки через «/» и скобки в скобках, уточнены правила (орфография -ing, for / since, could / was able to,
  seem to, dare, make / let, предлоги места и времени, фразовые глаголы и др.), исправлен перевод в Unit 7.
- Сокращения sb / sth раскрыты в somebody / something (107 мест). Unit 12: «около семи лет» с 2019 года.
- `tools/audio/record_missing.py` — запись недостающих фраз тем же голосом одной командой.

## 2026-12-17 — план дня больше не застревает
- Симуляция 3 недель показала: при плане на 15 минут новая тема выпадала почти каждый день, как только к
  повторению набиралось больше ~8 карточек (5 юнитов за 2 недели), а «Скажи своё» пропадало после 2-го дня.
- Теперь новая тема гарантирована хотя бы через день, «Скажи своё» — тоже через день (если ИИ доступен);
  в остальные дни — закрепление и проверки. Пауза новых тем при накопившихся повторениях осталась.
  В плане без новой темы объяснено: «вчера была новая — сегодня закрепляем».
- Пропущенный шаг не засчитывается как пройденный; новая тема считается пройденной после её карточек.
- Тесты: `plan_cadence_test` (ритм, пропуск, честная плашка) и проверка темпа в `sim_month`; вкладки юнита помещаются на iPhone.

## 2026-12-16 — «Скажи правильно» в конце сессии
- После сессии карточек (и шага плана) с ошибками — блок «Скажи правильно»: до 3 исправленных фраз с выделенной
  конструкцией. Послушай запись и повтори вслух: с микрофоном фраза проверяется (пунктуация и регистр не важны,
  при отличиях — разбор «Ты сказал → правильно»), без микрофона или когда говорить неудобно — кнопка «Сказал».
- На расписание карточек (FSRS) блок не влияет. Новый модуль `40-say-right.js`, тест `tests/say_right_test.py`.
  Новых фраз для записи нет: используются полные предложения карточек.

## 2026-12-16 — аудит карточек юнитов 1–15
- Проверены все 667 карточек юнитов 1–15 (272 из `units.json` + 395 сгенерированных из примеров). В 15 карточках
  добавлено 31 верный вариант ответа, которые раньше засчитывались как ошибка (AmE on weekends / Did you eat yet?,
  go swimming, другой порядок частей, had already gone и т. п.). Озвучиваемый текст не менялся, новых фраз для записи нет.
- Новый тест `tests/cards_audit_test.py`: каждый ответ из списка принимается, «известные ошибки» и исходная фраза
  в «Найди ошибку» не принимаются, варианты в выборе не повторяются, `full` совпадает с заданием. Хук `window.__eguCards(unitId)`.

## 2026-12-16 — ИИ-команда в GitHub
- Автоматизация: ночной цикл (идеи и взаимная критика Gemini/Claude → одна задача → PR), проверка каждого PR (тесты + второй ИИ) с автовливанием, `@claude` по запросу, тесты на каждый PR.
- Правило: в `main` напрямую не отправлять — только ветка и PR. Документы: docs/TEAM.md, ROADMAP.md.

## 2026-12-16 — репозиторий и сайт
- Код в GitHub `dnmkhan/grammar-CG-`, сайт https://grammar-cg.pages.dev (Cloudflare Pages, сборка `python3 tools/build.py` → `dist/site`). Claude подключён к репозиторию.

## 2026-12-16 — v7: модульная платформа, единый репозиторий
- Монолит (один index.html, 3 100 строк) разрезан на модули `src/css`, `src/js` (37 файлов) без изменения поведения;
  `tools/build.py` собирает версию для Claude и сайт. Все тесты перенесены в `tests/`, `run_all.py`.
- Из Antigravity: правило в выезжающей панели во время практики (📖 после ответа), запись своего голоса в
  «Повторяй за диктором» (сравнение «Диктор → Я»), бэкап прогресса в файл и загрузка из файла,
  service worker отвечает на Range-запросы к MP3 (iOS Safari).
- AGENTS.md — правила для Claude и Gemini; README — как вести проект через GitHub и Cloudflare Pages.

## 2026-12-16 — v6: «Не путай!», карта времён, блиц, словарь
- 25 пар похожих конструкций (150 заданий), карта 12 времён + «Угадай время», блиц 60 с, личный словарь,
  глаголы по группам, палитра Ctrl/⌘K, отмена ответа (Z), скрытая тема до ответа, учёт времени ответа,
  заморозки серии, дневная цель. Сайт: Gemini / OpenAI / OpenRouter / Claude без прокси, синхронизация через Gist.
- Записана озвучка для 1 591 фразы, которых не хватало (новые карточки, медицина, глаголы, «Не путай!»).

## Ранее (история разработки)

## Audio (recorded voice) — added 2026-12-11
- Voice: Kokoro v1.0 fp32 ONNX (/tmp/kok/kokoro-fp32.onnx, voices.bin from github thewh1teagle/kokoro-onnx releases), voice af_heart, speed 0.9.
- G2P: misaki[en] (American) in venv /tmp/tts312 (python3.12; spacy en_core_web_sm from GitHub). Custom names + homograph fixes in build/tts_text.py (LEX, HOMO, used to → /juːst/).
- build/audio_manifest.py → build/audio_manifest.json: every string the app speaks (exRow, cellHTML w/ RU, mistakes (listen), card full / t,e a[0], verbs v1 + "v1, v2, v3", prefs sample). key = FNV-1a32(UTF-8) of say()-text with collapsed spaces (same fn in app: fnv32/audKey).
- build/g2p_stage.py adds 'say' + 'ph'; build/tts_worker.py (2 workers) → /tmp/aud/wav; build/audio_encode.py → /tmp/aud/mp3 (RMS −18 dBFS, peak −1 dB, pads 60/140 ms, LAME VBR q5 24 kHz mono) + /tmp/aud/dur.json.
- build/audio_pack.py → app/audio/<pack>.mp3 (u001…u145, ua1…ua7, verbs, misc) + app/audio/index.json {p:[packs], k:{key:[pack, off, len, ms]}}.
- App: AUD module (blob URL on one <audio>, preservesPitch, rate; Web Audio fallback; iOS unlock with silent WAV on first pointerdown; LRU 24 packs). say() → recorded first (P.m.rec!==false) else Claude TTS / system. Shadowing pause = real duration × 1.1. Prefs «Озвучка»: Запись · голос Heart / Голос Claude / Системный.
- Anki: field Audio [sound:egu_<key>.mp3] for card answers and verbs; tts fallback if empty.

## Practice + weak spots — added 2026-12-11
- Capability `sample` declared. Unit tab 'speak' («Скажи своё»): task via sample.json (quick, cache:false), check via sample.json (default). Prompts in tabSpeak/prGetTask/prCheck; P.m.about (prefs) personalises tasks.
- Results: P.us[uid].sp (attempts), .pt/.ptl (current/recent tasks), errors → P.m.wj journal (150), own cards P.us[uid].my (type 'e', id 'my'+fnv) registered by regMy/regAllMy, states saved in unit docs.
- Stats: statAdd(uid,'c'|'q'|'s',g) → P.us[uid].e {ca,cw,ch,qa,qw,sa,sw,sh}, recent string .r, day counters P.m.days[k].a/.w. View #weak (vWeak): accuracy, 14-day bars, weak units, sections, strong units, journal; weak training (weakCardIds) + weak quiz (QZ.weak).

## Daily plan + mastery — added 2026-12-11
- Mastery: P.us[uid].sd = [[day, answers, errors]] (cards+quiz; g=1 / quiz wrong = error; MS_MIN=5 answers/day = a session). masteryOf(u).level 2 = last two sessions (different days) clean. msTrack in statAdd; toast on reaching 2. UI: unit pill #msBtn (modal msInfo), units list filter «Освоенные», home stat, notes after sessions/quizzes (msSessionNote).
- Plan: P.m.plan {day,len,steps[{k:rev|weak|theory|cards|check|speak,...,done}]}, buildPlan() daily (budget 10/15/25 min, trims by priority), route #plan (vPlan, runner PLC, runStep in #planBox), planDone → P.m.pd (days completed, planStreak). Home card planHomeHTML().

## Lesson v2 — added 2026-12-11
- content_lesson/lesson_extra_{1..4}.txt: per unit `I: RU situation >> EN model = RU`, `V: diagram code`, `Q: CCQ | opts // .. | k | expl` (2 per unit). build/lesson_merge.py merges into build/units.json (run after parse.py; then copy to app/data). NOT in content/ (parse.py globs content/*.txt).
- App: tabTheory rewritten (sections: Ситуация+CCQ, Суть+diagram, Как строится (formula chips fmlChips), Когда употреблять (numbered points, extra examples collapsed), Проверь себя (3 cards), Ошибки ✗/✓, Шпаргалка (+copy); mode toggle P.m.lmode full|sum; sticky TOC + reading progress). Diagram library DIAGS (37 types, SVG 640 wide).
- Model sentences recorded in audio pack 'intro' (manifest src 'intro').

## Платформа и сайт (2026-12-11)
- Платформенный вид: на ≥1024px слева боковая панель 252px, на телефоне нижние вкладки + «Ещё» (#navMore/#msheet).
- Модуль сайта (site_js.js, внутри index.html, работает только при window.EGU_SITE): ключ Claude API в localStorage egu5.apikey (не попадает в экспорт), адаптер siteSample() → api.anthropic.com (haiku-5-5 quick / sonnet-5-5 default), диктовка через webkitSpeechRecognition, «Скачать всё для офлайна» (кэш egu-audio-v1).
- build/site_build.py: app → site/ (manifest, иконки, sw.js, _headers, robots.txt). Тест: test/site_test.py (сервер на 8767 из site/).

## Практика v2 (2026-12-14)
- build/practice2_js.js заменил старые cardFrontHTML/answerHTML/renderSession/rateCard, quiz, listen, verbs.
- Статистика/«освоено» теперь по фактической правильности (раньше по кнопке оценки — неверные ответы с «Хорошо» считались верными).
- Автооценка: верно → «Дальше» (Хорошо), неверно → «Снова» + возврат в занятии; «мой ответ тоже верный», «Почти/опечатка» → самопроверка; «Спросить Claude» для переводов/исправлений (aiJudge, quick).
- Карточка не к повторению → «тренировка», расписание не меняется (кроме провала).
- Порядок: c/g → e/t/q, перемешано. Исправление ошибки: поле предзаполнено. Цифры 1–9 / Enter / Пробел.
- Задания из примеров уроков: buildExCards → u.xc (1655 шт., id 'x<unit>.<p>.<e>', gen:1), 40% в тестах.
- Слушать: «Повторяй», «Диктант», «Скажи по-английски». Глаголы: интервалы 1/3/7/14/30/60 (P.vb=[ok,miss,box,due]), ошибки повторяются в конце.
- Тесты: test/practice2_test.py, test/ai_judge_test.py; plan_test.py обновлён (window.__eguCur).

## Теория v3 (2026-12-14)
- content_lesson/explain_1..4.txt — объяснения для 238 пунктов без текста (или < 50 символов); вливаются в lesson_merge.py (формат "# <unit>.<point>").
- Встроенная проверка после пункта: один пример из пункта (≥3 примеров) скрыт и превращён в пропуск (PQ, mkCloze).
- Таблицы на телефоне: 2 колонки короткие → рядом (.two), длинные → парные карточки (.pair).
- Исправлено: шпаргалка (поломанная строка примера), дубль кнопок в конце урока, легенда формулы, зазор подсветки перед апострофом.
- «✓ прочитано» (P.us.th), «Продолжить с раздела» (P.m.lsPos, только локально).

## Обучение v3 (2026-12-14)
- build/learn3_js.js: диагностика (#diag, 19 групп по 8 юнитов pathOrder, 2 вопроса на группу; обе верны → P.us.kn=1 → nextNewUnit пропускает), шаг плана «Проверка знакомой темы» (kc: ≥5/6 → kn=2, иначе kn=0).
- «Собери фразу» (y:'b', u.xb, ~1550 шт. из примеров), ~17% заданий в тестах; Backspace / цифры.
- CONTRAST: 23 набора похожих тем → в «Тесте» и после теста юнита («Не путай с похожими темами»).
- «Не знаю» у вариантов выбора (карточки и тесты). Диагностика не пишет в статистику слабых мест.
- Тест: test/learn3_test.py; plan_test/practice2_test умеют отвечать на плитки (__eguCur().w).

## Обучение v4 (2026-12-14)
- build/learn4_js.js: FSRS-6 (параметры по умолчанию open-spaced-repetition) вместо SM-2; состояние карточки [due,ivl,ease(совм.),reps,lapses,last,S,D]; старые карточки мигрируют лениво (S≈интервал, D из ease). P.m.retention (0.85/0.9/0.95). dueIds сортирует по наименьшей вероятности вспомнить.
- Пиявки: lapses ≥ 4 → блок «не держится» с ссылкой на правило; список в «Прогрессе», тренировка трудных.
- «Почему?» (aiExplain, quick) после любого ответа, кроме q-карточек.
- Разминка до теории (prequestions) для не начатых юнитов, P.m.preDone.
- «Скажи по-английски»: микрофон → распознавание → сравнение по словам.
- #stats «Прогресс»: сила памяти, точность 30 дней, состояния карточек, прогноз 7 дней, маршрут по уровням, точность по разделам, активность, трудные.
- Тест: test/learn4_test.py.

## Симуляция и системные правки (2026-12-14)
- test/sim_month.py <from> <to> [acc]: подмена даты (localStorage __off), ежедневный план с ~85% верных; window.__eguStats().
- Найдено и исправлено: (1) тренировка слабых мест / проверки делали чужие юниты «начатыми» → лавина новых карточек без теории; теперь us.on только в «Карточках» юнита или в шаге плана этого юнита. (2) «Скажи своё» в плане без новой темы брал следующий не пройденный юнит и «начинал» его → теперь последний изученный. (3) План: ёмкость повторений 25/35/70 по длине, новая тема откладывается при долге > 10 (сообщение в плане), честные оценки времени (0.22 мин/повтор, 0.3/новая, 0.4/вопрос).
- Повторение: новые карточки равномерно вперемешку с повторениями.
- «Мои ошибки» (P.m.mx, 14 дней, до 80) — кнопка в «Повторении».
- Сайт: напоминание в календарь (.ics, ежедневно, P.m.remT).

## Теория v4 (2026-12-14)
- build/learn5_js.js. Новые разделы урока (LSEC: mean, work, self):
  - «Пойми смысл» (structured input по VanPatten): из 2-колоночных таблиц сравнения (≈63 юнита), фраза без выделения → выбрать значение (заголовок колонки), обратная связь с выделением и озвучкой.
  - «Разбор: как думать» (worked examples с затуханием): 1 разобран, 2 с подсказкой, 3 сам; карточки c/g с c.x ≥ 12 символов, не из разминки.
  - «Объясни своими словами» (self-explanation): Claude оценивает (score/good/missing/wrong/model), сохраняется в P.us.se; без Claude — сравнение с образцом u.k.
- Тест: test/learn5_test.py.

## Проверка качества (2026-12-15)
- Скорость: главная ≈1.4 с при 4× замедлении CPU, переходы 0.06–0.4 с. Тёмная тема — все новые экраны в порядке. Реальное окно артефакта (эмулятор) — запускается без ошибок.
- Главная при первом запуске: только диагностика + план (убран дублирующий блок). Обновлены «Как заниматься» и текст «Повторения» (автопроверка, FSRS).

## v6 — перенос лучшего из Antigravity (2026-12-16)
- ВАЖНО: живая версия артефакта (1797352264-5520) была новее локальной (аудиоповторение #audio, шаг плана listen, a11y, units.json с полями ru/cq, ~300 мед. карточек). Теперь база = живая: build/index_v5_base.html, app/data/*.json, build/units.json скопированы из артефакта. Локальные content/*.txt СТАРЕЕ units.json — не перегенерировать parse.py/lesson_merge.py поверх!
- Сборка: build/extra_parse.py (content_lesson/duels.txt, tenses.txt → build/extra.json), build/v6_merge.py (base + v6_js.js + v6_css.css + v6_site.js → app/index.html; при несовпадении якорей печатает FAIL).
- «Не путай!» #compare / #compare-<id>: 25 пар, 150 заданий (CARD id 'd:<duel>.<i>', c.duel, без statAdd), квиз 12 (6 своих + 6 из юнитов, тема скрыта q.blind), P.m.du[id]={b,l,d,n}, шаг плана k:'duel' (planDuel, не 2 дня подряд, P.m.duLast).
- Карта времён #tenses: 12 клеток, «Угадай время» (CARD 'tn:<i>.<g>'), P.m.tnBest.
- Блиц 60 с (BZ, P.m.bz / bzD), ошибки → mxAdd. Глаголы «По группам» (VGROUPS). Словарь #glossary (P.m.gl [{w,tr,ctx,u,b,due}], нажатие на слово в .ex .en/.full>span/.du-ex, перевод через SMP quick, CSV для Anki).
- Палитра Ctrl/⌘K, «/», «?»; кнопки в шапке (поиск, тема). Отмена ответа (sessSnap/sessUndo, Z). Медленный верный ответ → «было трудно» (SLOW_LIM, P.m.slow). Тема скрыта до ответа (P.m.blind). Заморозки серии (streakInfo: каждые 7 дней, макс 2) + дневная цель P.m.goal (по умолч. 40 ответов).
- buildDoc сохраняет все P.c с CARD.u===uid (включая d:/tn:).
- Сайт: провайдеры ИИ Anthropic/Gemini/OpenAI/OpenRouter напрямую из браузера (egu5.aiprov, egu5.apikey[.prov], egu5.aimodel.<prov>), без прокси; синхронизация через GitHub Gist (egu5.gist, токен не в экспорте).
- Аудио: пак v6 (214 фраз) + пак(и) x* для фраз живого units.json без записи. tts_overrides.json — произношение аббревиатур.
- Тесты: test/v6_test.py, test/v6_audio.py; plan_test учит шаги listen/duel и плитки.
