# Eval report: Ledger Desk tiny worker

Generated: 2026-12-22 from `eval/main-results.json` and `eval/heldout-results.json`.

Run again:

```bash
bun run eval          # 15 cases the founder can look at, both models
bun run eval:heldout  # 5 held-out cases, both models
bun run report        # writes eval-report.md
```

## What is measured

- **Category (code check):** the worker's `CODE:` line must equal the expected code exactly. A separate JavaScript assertion reads it.
- **Reason (judge):** a model judge grades only the `REASON:` line for its code as sound, weak or wrong, and passes only sound. It uses the chart and the bank line in its rubric.
- **Held-out cases** are never looked at while improving the worker, so their score is reported separately.

## Models and prices

| Model | Input, per 1M tokens | Output, per 1M tokens |
| --- | --- | --- |
| gemini-3.5-flash-lite | $0.30 | $2.50 |
| gemini-3.1-flash-lite | $0.25 | $1.50 |

Prices read on 22 December 2026 from https://aistudio.google.com/docs/pricing (paid tier list). Both models also have a free tier, so this run spent $0 in money. The costs below price the tokens at the paid rates, so the cost per job is what a paying customer would cover.

The judge was `gemini-3.5-flash-lite` on its free tier. Judge tokens are not part of the worker's cost per job. Free-tier limit on 22 December 2026: the stronger models (`gemini-3.5-flash`, `gemini-3.6-flash`, `gemini-3.8-flash`) answered 503 UNAVAILABLE, and the `gemini-2.5` models are retired for new users. So the judge shares a model with the main worker. Honest limit: a judge from the same family can share the worker's blind spots.

## Score

| Split | Model | Cases | Category right (code) | Reason sound (judge) | Passed both | Cost per job | Total cost | Errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| main | gemini-3.5-flash-lite | 15 | 15/15 | 15/15 | 15/15 | $0.000333 | $0.004994 | 0 |
| main | gemini-3.1-flash-lite | 15 | 15/15 | 14/15 | 14/15 | $0.000246 | $0.003687 | 0 |
| held-out | gemini-3.5-flash-lite | 5 | 5/5 | 5/5 | 5/5 | $0.000341 | $0.001703 | 0 |
| held-out | gemini-3.1-flash-lite | 5 | 5/5 | 5/5 | 5/5 | $0.000248 | $0.001242 | 0 |

## What failed

### main, gemini-3.5-flash-lite: 0 failed

No failures.

### main, gemini-3.1-flash-lite: 1 failed

- **C05** (common) `LEASE PAYMENT JANUARY 35,000.00 DR`
  - Worker answer: CODE: 6100 REASON: The bank line contains the word 'LEASE', which corresponds to the rent and lease category.
  - Right answer: 6100 (Rent)
  - Code check: pass - CODE: 6100 (right: 6100)
  - Reason judge: fail - API error: 503 Service Unavailable [{"error":{"code":503,"message":"This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.","status":"UNAVAILABLE"}}]

### held-out, gemini-3.5-flash-lite: 0 failed

No failures.

### held-out, gemini-3.1-flash-lite: 0 failed

No failures.

## Cost of every case

| Split | Case | Kind | Model | Input tokens | Output tokens | Cost (paid rates) |
| --- | --- | --- | --- | --- | --- | --- |
| main | C01 | common | gemini-3.1-flash-lite | 651 | 60 | $0.000253 |
| main | C01 | common | gemini-3.5-flash-lite | 651 | 62 | $0.000350 |
| main | C02 | common | gemini-3.1-flash-lite | 659 | 52 | $0.000243 |
| main | C02 | common | gemini-3.5-flash-lite | 659 | 60 | $0.000348 |
| main | C03 | common | gemini-3.1-flash-lite | 643 | 54 | $0.000242 |
| main | C03 | common | gemini-3.5-flash-lite | 643 | 53 | $0.000325 |
| main | C04 | common | gemini-3.1-flash-lite | 651 | 58 | $0.000250 |
| main | C04 | common | gemini-3.5-flash-lite | 651 | 56 | $0.000335 |
| main | C05 | common | gemini-3.1-flash-lite | 647 | 58 | $0.000249 |
| main | C05 | common | gemini-3.5-flash-lite | 647 | 54 | $0.000329 |
| main | C06 | common | gemini-3.1-flash-lite | 647 | 54 | $0.000243 |
| main | C06 | common | gemini-3.5-flash-lite | 647 | 52 | $0.000324 |
| main | C08 | common | gemini-3.1-flash-lite | 639 | 52 | $0.000238 |
| main | C08 | common | gemini-3.5-flash-lite | 639 | 50 | $0.000317 |
| main | C10 | common | gemini-3.1-flash-lite | 639 | 54 | $0.000241 |
| main | C10 | common | gemini-3.5-flash-lite | 639 | 50 | $0.000317 |
| main | C11 | common | gemini-3.1-flash-lite | 643 | 56 | $0.000245 |
| main | C11 | common | gemini-3.5-flash-lite | 643 | 56 | $0.000333 |
| main | C13 | common | gemini-3.1-flash-lite | 651 | 56 | $0.000247 |
| main | C13 | common | gemini-3.5-flash-lite | 651 | 58 | $0.000340 |
| main | C14 | common | gemini-3.1-flash-lite | 655 | 56 | $0.000248 |
| main | C14 | common | gemini-3.5-flash-lite | 655 | 58 | $0.000342 |
| main | C15 | common | gemini-3.1-flash-lite | 651 | 59 | $0.000251 |
| main | C15 | common | gemini-3.5-flash-lite | 651 | 55 | $0.000333 |
| main | C16 | awkward | gemini-3.1-flash-lite | 643 | 49 | $0.000234 |
| main | C16 | awkward | gemini-3.5-flash-lite | 643 | 48 | $0.000313 |
| main | C18 | awkward | gemini-3.1-flash-lite | 643 | 56 | $0.000245 |
| main | C18 | awkward | gemini-3.5-flash-lite | 643 | 60 | $0.000343 |
| main | C19 | costly | gemini-3.1-flash-lite | 659 | 64 | $0.000261 |
| main | C19 | costly | gemini-3.5-flash-lite | 659 | 59 | $0.000345 |
| held-out | C07 | common | gemini-3.1-flash-lite | 647 | 54 | $0.000243 |
| held-out | C07 | common | gemini-3.5-flash-lite | 647 | 54 | $0.000329 |
| held-out | C09 | common | gemini-3.1-flash-lite | 655 | 54 | $0.000245 |
| held-out | C09 | common | gemini-3.5-flash-lite | 655 | 58 | $0.000342 |
| held-out | C12 | common | gemini-3.1-flash-lite | 651 | 58 | $0.000250 |
| held-out | C12 | common | gemini-3.5-flash-lite | 651 | 54 | $0.000330 |
| held-out | C17 | awkward | gemini-3.1-flash-lite | 655 | 54 | $0.000245 |
| held-out | C17 | awkward | gemini-3.5-flash-lite | 655 | 60 | $0.000347 |
| held-out | C20 | costly | gemini-3.1-flash-lite | 651 | 65 | $0.000260 |
| held-out | C20 | costly | gemini-3.5-flash-lite | 651 | 64 | $0.000355 |

## Judge grades

| Model | sound | weak | wrong | no grade |
| --- | --- | --- | --- | --- |
| gemini-3.5-flash-lite | 20 | 0 | 0 | 0 |
| gemini-3.1-flash-lite | 19 | 0 | 0 | 1 |
