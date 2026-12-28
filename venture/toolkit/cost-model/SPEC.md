# Spec: costModel

## What it does

Computes the cost of one job for Ledger Desk: one month of books kept and
closed for one small shop. A job has four kinds of work: categorizing
transactions, matching bank lines, chasing exceptions, and preparing the
month's reports. Returns the total cost of one job, the cost per kind of work,
and the contribution at a given price.

## Inputs

- `prices`: model prices per 1,000 tokens (input and output), with the date read.
- `job`: one job, with:
  - `transactions`: number of bank transactions in the month.
  - `categorizeTokensIn`: tokens per transaction for categorizing (input).
  - `categorizeTokensOut`: tokens per transaction for categorizing (output).
  - `matchItems`: number of bank lines to match.
  - `exceptions`: number of exceptions to chase.
  - `exceptionTokensIn`: tokens per exception (input).
  - `exceptionTokensOut`: tokens per exception (output).
  - `reports`: number of reports to prepare.
  - `reportTokensIn`: tokens per report (input).
  - `reportTokensOut`: tokens per report (output).
  - `runtimeMinutes`: minutes of runtime per job.
  - `runtimeCostPerMinute`: cost of runtime per minute.
  - `reviewMinutes`: minutes a person spends reviewing the job.
  - `reviewerHourlyCost`: hourly cost of the reviewer.
  - `pricePerJob`: price the customer pays per job.

Every input has a label in `model.ts` and in `venture/docs/first-price.md`:
**measured** (counted or timed), **quoted** (given by an interviewee or a
published price list), or **guessed**.

## Rules

1. Categorizing cost = transactions × (categorizeTokensIn / 1000 × inputPrice + categorizeTokensOut / 1000 × outputPrice).
2. Matching is plain code, no model cost.
3. Exception cost = exceptions × (exceptionTokensIn / 1000 × inputPrice + exceptionTokensOut / 1000 × outputPrice).
4. Report cost = reports × (reportTokensIn / 1000 × inputPrice + reportTokensOut / 1000 × outputPrice).
5. Runtime cost = runtimeMinutes × runtimeCostPerMinute.
6. Review cost = reviewMinutes / 60 × reviewerHourlyCost.
7. Total cost = categorizing + exception + report + runtime + review.
8. Contribution = pricePerJob - total cost.
9. A price below cost gives a negative contribution.

## Output

- `costPerJob`: total cost of one job.
- `costByKind`: cost for each kind of work (categorize, match, exception, report, runtime, review).
- `contribution`: price minus cost.

## Cases (at least these)

1. One job with known inputs gives a known total cost (worked out by hand).
2. A price below cost gives a negative contribution.
3. Changing review minutes changes only the review cost and the total.
4. Changing the model price changes only model-based costs.
5. Zero transactions gives zero categorizing cost.
6. Contribution equals price minus total cost.
7. The typical job in `model.ts` gives the same cost and contribution shown in `venture/docs/first-price.md`.
