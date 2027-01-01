# Cost report: fifty jobs

## Method

Ran **50 made-up jobs on the Neon dev branch** with `scripts/run-jobs.ts` (run on 2027-01-01, Bun, seed 1818). The full output and per-job rows are in `docs/jobs-run.json`.

- **Made-up data:** 5 made-up shops (`madeup-shop-*`), 5 months (2026-07 to 2026-11): 5 shops × 5 months = 25 shop-month pairs, each used by 2 jobs (50 jobs). Each shop-month was seeded once with 4-7 bank transactions and an owner membership (`members`). Each job is one monthly close: 2-4 expenses with receipts, run through the same `recordExpense` flow the worker uses, through the governed door (DSoR) with the admitted rule `04-receipt-required@vbb95a42b6182` (version = first 12 hex of the document sha256 in the ksor build lock).
- **Real writes:** every job wrote customer and worker records to Neon (dev branch) through the **native-neon adapter** (`@neondatabase/serverless`, real Neon) and `NeonRecordStore`, using the **`ledger_app` role** (`NOBYPASSRLS`) so forced RLS applies. Tables: `assignments`, `steps`, `approvals`, `outcomes`, `documents`, `journal_entries`, `transactions`, `members`, `audit_log`. Each write is one Neon HTTP transaction with two SQL statements: `set_config('app.company_id', ..., true)` then the statement. Counts are deltas of the adapter's and store's query counters around each job, so seeding and cleanup are not counted.
- **Read-back:** after the run, row counts for the 5 made-up companies were read from Neon with the admin connection (483 rows in assignments, steps, approvals, outcomes, journal_entries and documents). `audit_log` is append-only, so its rows include earlier runs and are not in the 483.
- **Model turns:** no live model call was made in this script; the worker's model turns are covered by hard tests that use recorded model answers (`test/worker-recorded.test.ts`), so model cost is $0 measured. Free tiers cover Workers AI, Durable Objects, R2 and Neon (0.5 GB storage, 100 CU-hours per project per month on the free plan).
- **Approval waits:** a job that needs approval stores the approval row as `pending` with its signed link. No code runs while it waits (the tool parks in the Durable Object).

## Measured results

| Kind of work | Measured |
| --- | --- |
| Jobs run | 50 (5 shops × 5 months × 2) |
| Expense events (total in the 50 jobs) | 132 |
| — recorded through the door with receipt evidence | 93 |
| — waited for the accountant's approval (> 5000 PKR) | 15 |
| — flagged as possible duplicate | 12 |
| — asked the owner (unreadable receipt) | 12 |
| Neon writes (transactions) | 2,276 |
| Neon SQL statements (set_config + statement) | 4,552 |
| Neon writes per job | avg **45.52** (91.04 SQL statements) |
| Wall time for 50 jobs | 247.5 s (4 min 8 s) |
| Per job (code + Neon round trips) | avg 4,950 ms, p95 8,559 ms |
| Rows read back from dev branch (5 shops, excluding audit_log) | 483 |
| Model calls (network) | 0 in this script (recorded answers in tests) |
| Money spent | $0.00 (free tier) |

## Comparison with step 13 model

Step 13's cost model (`venture/toolkit/cost-model/model.ts`, `venture/docs/first-price.md`) prices a typical job of 200 transactions, 10 exceptions, 1 report. Its guessed lines and what we now know:

| Line | Step 13 guess | Measured / updated now | Difference and why |
| --- | --- | --- | --- |
| Database queries | not in step 13 model (earlier step 18 draft guessed 15 per job) | 45.52 Neon HTTP transactions = **91.04 SQL statements per job** (2,276 / 4,552 over 50 jobs) | Counted with the real Neon adapter, governed door and Neon worker-record store. Every transaction runs `set_config` for RLS, and door decisions write decision + intent + evidence audit rows. Made-up jobs are small (4-7 existing bank lines, 2-4 expenses), so this is a small-shop month; typical 200-transaction job not measured. |
| Runtime | 5 min × $0.001/min = $0.005 | **$0.00 spent** on Cloudflare Workers Free plan + Durable Objects free tier (within free limits) | `runtimeCostPerMinute` updated from guessed $0.001 to $0.00 (free plan, current run). The 5-minute duration is still guessed. The measured 4.95 s/job is code + Neon with no live model turn. |
| Model calls | 200 × (650 in, 54 out) tokens; step 6 measured labels | 0 network calls in the jobs script; recorded answers in hard tests | Not comparable: made-up jobs are small and tests use recorded answers. Live token cost per job stays unmeasured; step 6 tokens per bank line stay the measured label. |
| Approval wait | not in step 13 model | 15 waits, $0 | Confirmed: a waiting approval parks the tool and holds no running code or billed compute. |
| Review time | 30 min × $10/h = $5.00 (99% of cost) | not measured | Still guessed. No real person reviewed these made-up jobs. |
| Total at paid rates | $0.053 model + $0 runtime + $5.00 review = $5.05 | $0.00 spent (free tier) | The free tier covers this run. Step 13 review line unchanged. |

## What changed in the cost model's labels

- **Measured:** Neon writes/statements per job (45.52 writes = 91.04 SQL statements, counted in `scripts/run-jobs.ts`); runtime cost $0 on the free plan; approval waiting costs $0; 15 of 132 made-up expenses needed an approval, 12 were possible duplicates, 12 needed a question to the owner; remaining receipts (93) posted with receipt evidence and an audit trail.
- **Still guessed:** runtime duration with live model calls, model tokens per job for Ledger Desk's own jobs, review minutes, and the reviewer's hourly cost. These need a run with the live model and a real reviewer.

## Conclusion

The free tier covers all costs at this scale. The counted cost of a job is storage work (91 SQL statements per job for a small shop month), not compute while waiting for a person: the approval wait cost nothing. Review time in step 13 is still the line that decides contribution ($5.00 of $5.05), and it is still a guess.
