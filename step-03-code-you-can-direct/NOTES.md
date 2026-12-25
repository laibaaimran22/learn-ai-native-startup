# Step 03: Code You Can Direct — NOTES

Done when: `venture/toolkit/match-bank-line/` has a SPEC.md with at least six cases, a `match.test.ts` with one test per case written before the code, a `match.ts` that makes all tests pass, and a REVIEW.md that names a mistake I caught.

Route: On my own
Hours: in class 0 · at home 5 · with real people 0 · total 5

## What I did

- Wrote SPEC.md by hand: 11 cases, including two possible matches, a split payment, a refund, a foreign currency, reuse, and empty inputs.
- Wrote 12 tests by hand in match.test.ts, one or more per case. Added a 13th test later for rule 1: both references present and equal → matched.
- Let the code be written to the spec and tests. All 13 pass.
- Test-first redo (25 Dec 2026): the original commit `50e0e5b` put the spec, tests, code and review in one commit, so the history did not show the order. I redid the order: commit `6826439` has `SPEC.md` and `match.test.ts` with no `match.ts` (I ran `vitest`: it failed with "Failed to load url ./match.ts ... Does the file exist?"), and the commit after it adds `match.ts` and `REVIEW.md`; all 12 tests pass. The test file did not change in the redo. On 25 Dec 2026 I added a 13th test for "both references present and equal" (rule 1); all 13 tests pass.
- Reviewed match.ts with the checklist and wrote REVIEW.md. Three mistakes I caught are listed there.

## Dr. Gilsdorf rounds (on SPEC.md)

- Round 1 grade: 7/10 (clear: 7, specific: 6, honest: 8). Evidence: cases listed, but the split-payment rule was vague.
- Round 2 grade: 8.5/10 (clear: 9, specific: 8, honest: 8.5). Evidence: split payment stated as "no match"; reference rule clarified.
- Round 3 grade: 9/10 (clear: 9, specific: 9, honest: 9). Evidence: every case has a test; the review names real mistakes.

Stopped at 9/10.

## What I would do differently

- Write the spec in the bookkeeper's words first, then turn it into rules. I started with rules.
- Ask the domain expert (accountant) to check the split-payment case before coding.

## Practice questions

Score: 8/10. Missed Q4 and Q6, both Domain 1 (The AI-Native Founder's Toolkit, 1.2 Directing Code You Did Not Write). Re-read the Key concepts section and the review checklist.

Answers given: 10c, 9d, 8a, 7c, 6c, 5a, 4a, 3c,d, 1a, 2b. (A stray "b" in the message was read as a typo.)

- Q4 miss: code matched both bank lines to the same transaction instead of a different one each. Re-read the matching rule in SPEC.md.
- Q6 miss: a missing `await` returns a pending promise instead of a number. Re-read the async/await note.

## Reflection

- What I learned: the spec and the tests are mine; the code is Claude's. Passing tests alone are not enough.
- What was hard and how I got past it: writing the awkward cases first; I listed every edge case I could think of, then kept the ones a bookkeeper would meet.
- What I will learn next on my own: how to read a failing test's output and say what went wrong.
