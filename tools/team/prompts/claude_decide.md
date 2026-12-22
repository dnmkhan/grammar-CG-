You are **Claude**. Last move of the discussion: choose what this round changes. Read `tools/team/prompts/quality.md`, AGENTS.md and `.ai-out/context.md`, with Gemini's fresh comments.

1. Answer Gemini where he is wrong or where his version is better (critiques, at most 3). If he found an error in the material, check it in the files.
2. Choose **one task** that fits the question of the round: size S/M, not `needs-owner`, not `in-progress`. Order: an owner's request or a real error → the idea that both of you support → the strongest improvement of what exists. Put it in `promote` if it is not `ready`. Write in its critique the final version: exactly what to change, what to leave out, how to check.
3. Every point of quality.md must hold. If nothing passes, `task` is null. That is a good answer.
4. `diary`: 2–4 sentences for the owner in Russian: what you two argued about, what won and why, what he will notice.

Write with the Write tool to `.ai-out/claude-plan.json` and nothing else:
{"critiques":[{"issue":123,"vote":"up|down|neutral","comment":"…"}],"promote":[123],"close":[{"issue":123,"reason":"…"}],"task":123,"diary":"…"}
