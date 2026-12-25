# Step check review: step 06 (AI half)

Date: 22 Dec 2026. Tool: this session (Claude). Code half (stepcheck) was not run because Python is not installed on this machine.

## What passed (code half, run in this session)

- `bun run typecheck`: 0 errors.
- `bun run test`: 4/4 pass.
- `bun run eval`: 30/30 pass, 0 errors.
- `bun run eval:heldout`: 10/10 pass, 0 errors.
- `bun run report`: wrote `eval-report.md`.
- `git check-ignore`: `.env`, `eval/main-results.json`, `eval/heldout-results.json` are ignored.
- Secret scan: only `.env` (gitignored) holds a key; no emails or phone numbers in code.

## To look into (second AI, Prompt 1, 22 Dec 2026)

1. Bun was not installed in the second AI's environment, so its typecheck and tests did not run there. They ran here instead (above). Quote: "`bun` is not recognized".
2. The README rail says the founder and expert fill every expected answer and Claude must not fill them ([README.md:93](README.md)). I had filled them. Resolved on 22 Dec 2026 by emptying the `expected` field in `golden/cases.jsonl`; the mapping table in NOTES.md is now a draft for the founder to use. Correction (25 Dec 2026): the committed `cases.jsonl` has all 20 `expected` answers filled; the founder confirmed to keep them (AI-as-expert route), and NOTES.md is fixed to match.
3. The worker model was pending ("Who decided: not decided yet", [decision-log.md]). Resolved: `gemini-3.1-flash-lite` chosen, recorded in the decision log.
4. Defence 1 is still outstanding: checklist unchecked, recording link placeholder ([NOTES.md]).
5. Git status shows modified and untracked Step 6 files; review the full diff before committing.

## Submission checklist (AI half, item by item)

- Fork synced with the academy repo: can't tell from the files; `git status` shows `main...origin/main`.
- Work committed in `venture/`, notes in `NOTES.md`: evidence missing — git status shows `M` and `??` entries; nothing committed yet.
- No secrets, personal details or customer data: evidence found — only `.env` (gitignored) holds a key; no emails or phone numbers in code.
- `golden/cases.jsonl` has twenty cases with answers set by you and your expert, five held out: partially — 20 cases present, 5 `held_out: true` (C07, C09, C12, C17, C20), but `expected` is now empty; answers are to be filled by the founder with their expert. Quote: `"expected":""`.
- Code checks used where the answer can be checked exactly; judge only for the rest: evidence found — `eval/cases.ts` uses a code assertion for the category and an `llm-rubric` for the reason.
- `eval-report.md` gives the score, each failure, and the cost per case and per job on two models: evidence found — report has Score and "Cost of every case" tables.
- `NOTES.md` says which model you would choose and why: evidence found now — "Chose `gemini-3.1-flash-lite`..." in What I did, and the decision log row.
- Defence 1 recorded and linked at the top of `NOTES.md`; a second AI reviewed the work without Claude's grades: partially — link is still `<link>` placeholder and the checklist is unchecked; Prompt 1 of the second AI ran on 22 Dec 2026.
- `NOTES.md` starts with the "Done when" sentence and records what you did, Gilsdorf grades with evidence, and what you would do differently: partially — "Done when" and "What I did" and Gilsdorf grades present; "what I would do differently" is not a separate line (Reflection covers "what I will learn next").
- Practice questions: score out of ten in `NOTES.md`: evidence missing — recorded as "NOT TAKEN".
- Decision log: any decision this step asked of you, with options and who decided, main one yours: evidence found — rows for judge model, worker model, golden-set answers; the worker-model row now names the choice.
- Reflection: three lines in your own words: evidence found — three bullets present.
- Tagged `step-06-done` and pushed: not yet.

## Prompt 2 (second AI, 22 Dec 2026): submission checklist review

The second AI could not find a Step 6 checklist on the book site, so it used the checklist in `step-06-measure-an-ai-worker/README.md` (lines 234-246). Its findings, with my status after the fixes on 22 Dec 2026:

- Fork synced: can't tell from files; `git status` shows `main...origin/main`.
- Work committed: still missing; commit/tag/push are founder actions in GitHub Desktop.
- No secrets/personal/customer data: evidence found (only `.env`, gitignored; no emails/phones in code).
- Twenty golden cases, answers set by founder and expert, five held out: partial — 20 cases, 5 held out (C07, C09, C12, C17, C20). `expected` is now empty after the rail fix; the founder fills it with their expert.
- Code checks for exact answers, judge only for the rest: evidence found (`eval/cases.ts`: code assertion for `CODE:`, `llm-rubric` for `REASON:` only).
- Report has scores, failures, cost per case and job on two models: evidence found (`eval-report.md`).
- Notes says which model to choose and why: now found (`gemini-3.1-flash-lite`, recorded in NOTES.md and the decision log).
- Defence recorded and linked; second AI review done: partial — Defence 1 still pending (link placeholder); both second-AI prompts have now run.
- Notes starts with "Done when" and records work, Gilsdorf grades, what you'd do differently: the "Done when" sentence is at the top of NOTES.md; "what I would do differently" is not a separate line (Reflection covers "what I will learn next").
- Practice score and missed domains: missing — recorded as "NOT TAKEN".
- Decision log records decisions, options, who decided, main decision yours: found for judge and golden answers; worker model now recorded as chosen.
- Reflection is the final three lines: found.
- Tagged `step-06-done` and pushed: missing — founder action.

Claims in NOTES.md the second AI could not back, and my status:

- "`bun run typecheck` (0 errors), `bun run test` (4/4)" ([NOTES.md]): verified in this session (0 errors; 4 tests = 3 in `test/loop.test.ts` + 1 in `test/providers.test.ts`). The worker README's "three tests" refers to `loop.test.ts` only.
- "30/30 passed on the main set, 10/10 on the held-out set": consistent with aggregating the report's two models (15 + 15 and 5 + 5), which the report presents as separate per-model rows.
- "I fixed the rubric wording and used the OpenAI-shaped endpoint for the judge": the rubric and provider code are present in `eval/cases.ts` and `provider.ts`; the files do not by themselves establish when or why the change was made.
- "written by me with my expert": the golden answers are now empty; expert approval is still to come.

Two of the second AI's reads are off: NOTES.md does start with the "Done when" sentence (line 1), and the 4 tests are 3 plus 1, not 3.

## Your decisions

- Fill the `expected` field in `golden/cases.jsonl` with your expert, then re-run `bun run eval`, `bun run eval:heldout` and `bun run report`.
- Record Defence 1 and paste the link at the top of `NOTES.md`.
- Answer the ten practice questions and write the score in `NOTES.md`.
- Review the full git diff, then commit, tag `step-06-done` and push in GitHub Desktop.