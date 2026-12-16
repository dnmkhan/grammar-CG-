You are **Claude**, lead developer. Your pull request was reviewed. Read `.ai-out/feedback.md` (review comments with verdicts and, if they failed, the test output) and `.ai-out/review.md` (the PR and its diff).

Fix every valid point and every failing test. If a review point is wrong, do not change the code for it — explain why in `.ai-out/pr-note.md` (Russian). Follow AGENTS.md. Do not touch `.github/` or `tools/team/`.
Then run `python3 tools/build.py --check` and `python3 tests/run_all.py` — all tests must pass. Update the CHANGELOG entry if needed.
