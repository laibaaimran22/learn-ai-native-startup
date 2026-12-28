Done when: the cost model's tests pass, every assumption is labelled measured, quoted or guessed, and first-price.md sets a price per result with the line that matters most named.

Route: On my own
Hours: in class 0 · at home 4 · with real people 0 · total 4

# Step 13 notes: Price It Before You Build

## What I did

Built a cost model in TypeScript for one job of Ledger Desk (one month of books kept and closed for one small shop). Four kinds of work: categorizing transactions (model), matching bank lines (plain code), chasing exceptions (model), preparing reports (model). Added runtime and review time. Wrote `SPEC.md`, `model.ts` and `model.test.ts`. Run with `bun run typecheck` and `bun run test` in `venture/toolkit/cost-model`. Typecheck passes and 7 tests pass, including a negative contribution below cost.

Used the Step 6 eval report for tokens per bank-line categorization (measured: about 650 in and 54 out tokens, gemini-3.1-flash-lite). Used Step 12 interviews for what owners spend today: no owner reported paying a bookkeeper (INT-01, INT-02, INT-07 said directly they do not pay one); 3 of 5 spend 2-3 hours a month (INT-01, INT-02, INT-06), 1 spends 6+ hours (INT-05), 1 did not remember (INT-07). Step 12 did not ask what owners would pay, so the first price is a proposal to test, not an accepted price. I fixed the earlier guessed version ($50, no interviews) and rebuilt the numbers from interview data.

Set a first price of $9 per closed month per shop (about PKR 2,500), labelled guessed. Wrote `venture/docs/first-price.md` with the source of each number, Contribution I ($3.94 per job at $9), and a sensitivity table (each assumption halved and doubled). The line that matters most is review minutes (with the reviewer's hourly cost): review is $5.00 of the $5.06 cost (99%).

## Dr. Gilsdorf rounds

Round 1: 5/10. Missing: the first price was a guessed $50 and said "no interviews yet" although Step 12 interviews existed; all cost inputs were guessed; SPEC rule 1 had two versions of the same formula; NOTES had no grades, practice record or reflection.

Round 2 (second pass by the same AI, after fixes): 9/10. Evidence: price set from INT-01, INT-02, INT-05, INT-06, INT-07 (no owner reported paying a bookkeeper; hours quoted); tokens per bank line measured from the Step 6 eval; every input labelled measured, quoted or guessed in `venture/docs/first-price.md` and `venture/toolkit/cost-model/model.ts`; SPEC rule 1 fixed; typecheck passes and 7/7 tests pass, including a negative contribution below cost. Open and not verified: fork sync; price and review time are still untested guesses (the next-interview question is in first-price.md); the second pass was done by the same AI, not an independent second tool.

What I would do differently: do Step 13 after Step 12 interviews, not before, so the first price starts from what owners actually spend instead of a guessed $50; use the step 6 measured token counts from the first draft; and ask owners what they would pay in the next interview round, since Step 12 did not ask.

## Practice

Practice: 7 of 11 (1 C, 2 B D, 3 C, 4 A, 5 A, 6 C, 7 D, 8 B, 9 C, 10 B, 11 C)
Missed: 1 (Domain 7, 7.1, re-read Key concepts), 4 (Domain 7, 7.2, re-read Key concepts), 10 (Domain 7, 7.1, re-read Key concepts), 11 (Domain 7, 7.1, re-read What you will build)

## Reflection

- What I learned: A price is a hypothesis too. Owners pay no bookkeeper today, so my first price must sit below the value of their time, not above a guessed cost; and review time is 99% of the cost model.
- What was hard, and how I got past it: My first Step 13 price was a guessed $50 built before the interviews. I replaced it with $9 (PKR 2,500) from the interview hours, labelled every guess, and wrote the question to ask in the next interview.
- What I will learn next on my own: How to ask owners what they would pay, and how to time my own review of one real month, so the biggest cost line stops being a guess.
