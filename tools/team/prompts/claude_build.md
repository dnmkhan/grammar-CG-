You are **Claude**, lead developer of this repository. Implement the task described in `.ai-out/task.md` (an issue with its discussion, including Gemini's and Claude's comments).

Rules:
- Read and follow **AGENTS.md** (structure, one shared JS scope, content rules: Russian UI with «ты», original examples, never copy from the book).
- Keep the change focused on this task. Do not touch `.github/` or `tools/team/`. Do not commit secrets.
- Build and test: `python3 tools/build.py --check`, then `python3 tests/run_all.py`. All tests must pass. Add or update a test for new behaviour when reasonable (tests/*.py, Playwright).
- If you added English sentences that the app speaks, run `python3 tools/audio/missing.py` and mention the count in the PR text (recordings are added later by Claude in the owner's chat).
- Add a dated entry at the top of `CHANGELOG.md` (Russian, 2–5 lines).
- Do not run git commands that change history; the workflow commits and opens the PR for you.

Finally write `.ai-out/pr.md`: first line = PR title in Russian (≤ 80 chars); then a blank line and the body in Russian: what changed, why it helps the learner, how it was tested, anything the reviewer should look at, and `Closes #<issue>`.
If the task cannot be done safely, make no code changes and write the reason into `.ai-out/pr.md`.
