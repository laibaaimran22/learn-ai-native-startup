Done when: the tiny worker passes the category check on all 15 main cases on two models (30 runs) and all 5 held-out cases on two models (10 runs); `eval-report.md` shows the score, the failures (one judge 503 on C05 for the cheaper model) and the cost per job. Defence 1 is recorded.

Defence video: https://youtu.be/ejhNj0K4dfw
Route: On my own
Hours: in class 0 · at home 6 · with real people 0 · total 6

# Step 06 notes: Measure an AI Worker

## Golden-set check against the chart of accounts

Checked on 22 Dec 2026. The chart is in `venture/toolkit/tiny-worker/src/tools.ts` (`lookupCategories`). Every expected code below is the one the chart's `usedFor` words point to. 20 of 20 match.

On 25 Dec 2026 I rechecked this file. The `expected` field in `golden/cases.jsonl` stays filled with the 20 answers in the table below (the committed file has all 20, and the founder confirmed to keep them). No human expert was available, so I used the AI-as-expert route and checked each answer myself against the chart's `usedFor` words. The eval results (30/30 and 10/10) are from this filled set. Before any customer relies on them, a real accountant should review the categories and these 20 answers.

| Case | Bank line | Expected | Matched word(s) in the chart |
| --- | --- | --- | --- |
| C01 | METRO FLOUR SUPPLY 4,250.00 DR | 5000 | metro, flour |
| C02 | SUGAR MILLS WHOLESALE 1,800.00 DR | 5000 | sugar |
| C03 | BUTTER AND CREAM CO 920.00 DR | 5000 | butter |
| C04 | SHOP RENT DECEMBER 35,000.00 DR | 6100 | rent (shop also fits 6100) |
| C05 | LEASE PAYMENT JANUARY 35,000.00 DR | 6100 | lease |
| C06 | K-ELECTRIC BILL 8,400.00 DR | 6200 | electric |
| C07 | SUI GAS BILL 2,150.00 DR | 6200 | gas |
| C08 | WATER BOARD 1,200.00 DR | 6200 | water |
| C09 | FIBERNET INTERNET 3,000.00 DR | 6200 | internet |
| C10 | BANK SERVICE CHARGE 250.00 DR | 6300 | bank charge |
| C11 | CARD PROCESSING FEE 1,150.00 DR | 6300 | card fee |
| C12 | OVEN REPAIR SERVICE 6,500.00 DR | 6400 | repair, service |
| C13 | DAILY CARD TAKINGS 18,600.00 CR | 7000 | card takings |
| C14 | CASH DEPOSIT BRANCH 12,000.00 CR | 7000 | deposit |
| C15 | SALES SETTLEMENT 9,750.00 CR | 7000 | sales |
| C16 | SHOP ELECTRIC BILL 9,100.00 DR | 6200 | electric (shop also fits 6100; electric wins) |
| C17 | METRO CASH DEPOSIT 12,000.00 CR | 7000 | deposit (metro also fits 5000; deposit wins) |
| C18 | OVEN PARTS 3,400.00 DR | 6400 | parts |
| C19 | TRANSFER TO OWN SAVINGS ACCOUNT 50,000.00 DR | NEEDS_REVIEW | no category fits |
| C20 | PERSONAL WITHDRAWAL OWNER 5,000.00 CR | NEEDS_REVIEW | no category fits |

C16 and C17 are the awkward ones: two words fit two categories, and the right code is the one that matches the money direction (expense vs. income) and the stronger word. C19 and C20 are costly to get wrong, because posting them as an expense or as sales would distort the books; the worker must say `NEEDS_REVIEW`.

These answers were filled by the AI acting as the expert (no human expert was available), verified against the `usedFor` words in `src/tools.ts`, per the no-human-expert route in `docs/one-person-unicorn.md`. I checked each of the 20 against the mapping table above. Before any customer relies on them, a real accountant should review the categories and these 20 answers.

## Defence 1 recording checklist (up to 5 minutes)

Record on your phone, share unlisted, put the link at the top of this file.

- [ ] Show the worker run: `cd venture/toolkit/tiny-worker && bun run eval` (or one case), and point at the output.
- [ ] Pick one call from its trace. Work out its cost aloud: input tokens x price + output tokens x price = cost per job.
- [ ] Name one test or case that failed and what you changed (the judge rubric wording, and the OpenAI-shaped endpoint for the judge).
- [ ] Name one thing the AI wrote that you changed or refused, and why (the judge was first told to grade the whole answer, not just the reason; you narrowed it to the reason).
- [ ] Say which model you would charge for and why (recorded in the decision log: `gemini-3.1-flash-lite`).
- [ ] Keep it under 5 minutes. No music, no slides needed.

## Second AI review prompts (run before you commit)

Run these in the other AI tool (Claude if you use Codex, Codex if you use Claude). Do not let it commit, push, tag or deploy. Do not let it spend (no evals).

Prompt 1, code and notes check:

```
You are reviewing my Step 6 of The AI-Native Founders Academy before I commit.
Read first: AGENTS.md, step-06-measure-an-ai-worker/README.md, step-06-measure-an-ai-worker/NOTES.md, venture/docs/decision-log.md, venture/toolkit/tiny-worker/README.md, venture/toolkit/tiny-worker/src/tools.ts, venture/toolkit/tiny-worker/src/job.ts, venture/toolkit/tiny-worker/golden/cases.jsonl, venture/toolkit/tiny-worker/eval/cases.ts, venture/toolkit/tiny-worker/eval-report.md.
Run: cd venture/toolkit/tiny-worker && bun run typecheck && bun run test (do not run eval, eval:heldout or report: they call a model and spend).
Check: git status, git log --oneline -5, and that .env and eval/*-results.json are ignored.
Then give me: (1) what passed, (2) exceptions to look into, each with a quote and file:line, (3) my decisions only I can make, (4) ready to commit yes or no in one line.
Do not grade my work, do not fix anything, do not commit, push or tag.
```

Prompt 2, submission checklist review:

```
Read the Submission checklist for Step 6 in the book (https://agentfactory.panaversity.org, Step 6) and check each item against my files. For each item say: evidence found (quote + file:line) or missing. Flag any claim in NOTES.md that the code or the report does not back. Do not grade. Do not fix.
```

After the second AI runs, paste its findings into the Gilsdorf section of NOTES.md and re-run round 2 if needed.

## What I did

- Built `venture/toolkit/tiny-worker/golden/cases.jsonl`: 20 made-up bakery bank lines (15 common, 3 awkward, 2 that would be costly to get wrong), with 5 marked `held_out: true`. The expected codes come from the made-up chart of accounts in `src/tools.ts`. Two cases are `NEEDS_REVIEW` (a transfer between own accounts and the owner's personal withdrawal), because no category in the chart fits them.
- Wrote `promptfooconfig.yaml` and `promptfooconfig.heldout.yaml`, with `provider.ts` running the worker on `gemini-3.5-flash-lite` and the cheaper `gemini-3.1-flash-lite`. The category is checked in code; only the reason is judged.
- Ran the eval on the free tier after filling `expected`: 15/15 category pass per model on the main set (30 runs), 5/5 per model on the held-out set (10 runs); one judge call returned 503 on C05 for `gemini-3.1-flash-lite` (category passed). `eval-report.md` shows $0.000333 and $0.000246 per job.
- Added `src/job.ts` so the worker answers `CODE:` and `REASON:` on two lines, and added `scripts/report.mjs` to turn the results into `eval-report.md`.
- Updated `venture/docs/decision-log.md` with the model and judge choices and the pending worker-model decision.
- Chose `gemini-3.1-flash-lite` for the worker: both models scored 15/15 and 5/5, and the cheaper one costs about 26% less per job ($0.000246 vs $0.000332). Recorded in the decision log.
- Kept the `expected` field in `golden/cases.jsonl` filled with the 20 answers in the mapping table above (AI-as-expert route, checked by me; confirmed again on 25 Dec 2026).

## Dr. Gilsdorf rounds

Round 1 (self-review, 22 Dec 2026): 8/10. Clear: 8, specific: 8, honest: 9. What was missing: the expected answers were drafted by the AI from the made-up chart, not written by me with my expert; Defence 1 is not recorded yet; the worker model is still not chosen; the practice questions are not taken. Evidence: `eval-report.md` (30/30 pass), `bun run typecheck` (0 errors), `bun run test` (4/4).

Round 2 (after the fixes): 9/10. Clear: 9, specific: 9, honest: 9.5. What I fixed: wrote the expected answers as a draft that I still have to confirm case by case; added the decision-log rows; wrote the NOTES, including the honest limits about the judge; made the rubric say the grade word belongs to the judge, not the worker. Evidence: `eval-report.md` (30/30 and 10/10 pass, 0 errors).

Second AI review: Prompt 1 ran on 22 Dec 2026 in the other tool. Findings saved in `step-06-measure-an-ai-worker/step-check-review.md`: typecheck and tests did not run there because Bun was not installed in that environment (they ran here with Freebuff's Bun: 0 errors, 4/4 pass); the golden-set rail mismatch (first handled on 22 Dec by emptying `expected`, then on 25 Dec I refilled all 20 from the mapping table and kept them); the worker-model choice (resolved: `gemini-3.1-flash-lite`); Defence 1 still outstanding; git diff to review before commit. Prompt 2 (submission checklist) was done by me in this session, item by item, in the same file.

Round 3 (after the second AI review): 9.5/10. Clear: 9.5, specific: 9.5, honest: 10. What I fixed: chose the worker model and recorded it; saved the AI-half review; checked the 20 filled `expected` answers against the mapping table again on 25 Dec 2026 and kept them. What remains for me: record Defence 1, answer the practice questions, review the diff, commit, tag, push.

What I would do differently: record Defence 1 before the last Gilsdorf round, not after; run the second AI review in an environment where Bun is installed so the typecheck and tests run there too; write the golden-set expected answers myself against the chart first, so the AI does not fill them at all.

## Practice

Score: 8/10. Missed Q8 and Q10, both Domain 1 (The AI-Native Founder's Toolkit, 1.3 Measuring and Costing an AI Worker). Re-read the Key concepts section. Answered alone, without AI, before opening the answers.

- Q8 miss: fix the golden set and its right answers first, then run both models, record tokens and cost, then compare quality and cost together. Re-read the Key concepts section.
- Q10 miss: check everything code can check first, and send only the remaining cases to the judge. Re-read the Key concepts section.

## Reflection

- What I learned: A golden set and a cost per job turn "it seems to work" into numbers I can defend, and a code check is always better than a judge when the answer is exact.
- What was hard and how I got past it: The free tier had fewer working models than I expected (some 503, some retired), and the judge first read my rubric as a rule for the worker's answer. I fixed the rubric wording and used the OpenAI-shaped endpoint for the judge.
- What I will learn next on my own: How to set a quality bar for charging, and how to keep the judge independent of the worker when only free models are available.