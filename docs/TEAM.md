# ИИ-команда: как Claude и Gemini улучшают тренажёр сами

## Как это устроено

GitHub — общий офис. Задачи и идеи — это **Issues**, изменения — **Pull Requests (PR)**.
Каждую ночь (около 02:17 по Алматы) запускается цикл:

1. **Вечером (21:05)** — ход **Gemini**: читает проект и задачи, предлагает до 2 идей и пишет отзывы на идеи Claude.
2. **Ночью (02:17)** — ход **Claude**: пишет отзывы на идеи Gemini, предлагает до 2 своих, одобряет лучшие (метка `ready`)
   и выбирает **одну задачу** на сегодня. Твои задачи (`from-owner`) — всегда первые.
3. **Claude делает задачу** в отдельной ветке, прогоняет тесты и открывает PR.
4. **Проверка:** тесты запускаются сами, **Gemini** проверяет изменения. Есть замечания — Claude исправляет,
   и проверка повторяется (до 3 кругов).
5. Тесты зелёные и Gemini согласен — изменение **само попадает на сайт**.
   Если они не договорились или изменение большое — PR ждёт тебя с меткой `needs-owner`.
6. В issue **«📓 Дневник команды»** появляется сводка: что решили, что сделали.

## Что делаешь ты

- **Ничего обязательного.** Занимайся на сайте. Раз в несколько дней загляни в «Дневник команды».
- Заметил проблему или хочешь что-то — **New issue** (шаблон «Задача или замечание», метка `from-owner`):
  одна-две строки, можно с телефона в приложении GitHub. Команда возьмёт это первым.
- Метка `needs-owner` — ИИ спрашивают твоё мнение: ответь комментарием, поставь `ready` или закрой issue.
- Хочешь что-то сразу — напиши в любом issue комментарий `@claude сделай …`.
- Можно и вручную: GitHub → **Actions → Team · daily → Run workflow** (запуск цикла прямо сейчас).

## Безопасность

- Ключи хранятся в GitHub Secrets — ИИ их не видят.
- Тесты не дают влить сломанное. Изменения в самой автоматизации команды всегда ждут тебя.
- **Пауза:** Settings → Secrets and variables → Actions → вкладка Variables → `TEAM_PAUSED` = `true`.
- Не хочешь автоматического вливания: переменная `TEAM_AUTOMERGE` = `false` — тогда всё ждёт твоего Merge.

## Настройка (один раз)

1. **Токен Claude** (подписка). На Mac в Терминале:
   `curl -fsSL https://claude.ai/install.sh | bash`, затем `claude setup-token`. Войди в свой аккаунт Claude
   и скопируй выданный токен.
2. **Ключ Gemini** — бесплатно на https://aistudio.google.com/apikey → Create API key.
3. На GitHub в репозитории: **Settings → Secrets and variables → Actions → New repository secret**:
   `CLAUDE_CODE_OAUTH_TOKEN` = токен Claude, `GEMINI_API_KEY` = ключ Gemini.
4. **Settings → Actions → General** → Workflow permissions: **Read and write permissions** и галочка
   **Allow GitHub Actions to create and approve pull requests** → Save.
5. Проверка: **Actions → Team · daily → Run workflow**. Через 10–40 минут — сводка в «Дневнике команды».

## Gemini на твоей подписке Google AI Pro (через твой Mac)

Сильный Gemini из подписки работает только через Antigravity CLI на твоём компьютере, поэтому часть Gemini
выполняется на твоём Mac как «помощник GitHub» (self-hosted runner). Mac должен быть включён и не спать —
если он спит, задача Gemini подождёт и выполнится, когда ты откроешь крышку (до 24 часов). Если Gemini долго
недоступен, проверку делает отдельный запуск Claude, чтобы работа не стояла.

Настройка (один раз, ~10 минут, в Терминале Mac):
1. **Antigravity CLI:** `curl -fsSL https://antigravity.google/cli/install.sh | bash`, затем `agy` —
   войди аккаунтом Google с подпиской AI Pro, выбери самую сильную модель (`/model`), выйди (`/quit`).
   Проверка: `agy -p "Скажи привет"` должно ответить.
2. **Помощник GitHub:** репозиторий → Settings → Actions → **Runners → New self-hosted runner** → macOS, ARM64.
   Выполни показанные команды по очереди. На вопрос *Enter any additional labels* введи `gemini-mac`,
   остальное — Enter. Затем в той же папке: `./svc.sh install` и `./svc.sh start` (запуск в фоне при входе в систему).
3. Settings → Secrets and variables → Actions → **Variables → New repository variable**: `GEMINI_MAC` = `true`.
4. Проверка: Actions → **Team · Gemini daily** → Run workflow. Через пару минут в «Дневнике команды» появится ход Gemini.

Выключить: переменная `GEMINI_MAC` = `false` (тогда Gemini работает через ключ API) или `./svc.sh stop`.
