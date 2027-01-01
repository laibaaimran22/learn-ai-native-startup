# First price: Ledger Desk

Price per result: one closed month of books for one shop, one outlet.

## What interviewees spend today

From the five target-profile interviews (clothing-shop owners, 1 outlet, Karachi; `venture/evidence/interviews/INT-01.md` to `INT-07.md`):

- **Cash:** no owner reported paying a bookkeeper. INT-01, INT-02 and INT-07 said directly that they do not pay one; the notes for INT-05 and INT-06 record no bookkeeper payment but do not state the answer. Owners do the work themselves or with a salesman. **Quoted.**
- **Time:** 3 of 5 spend 2-3 hours a month on the books (INT-01, INT-02, INT-06); 1 spends 6+ hours (INT-05); 1 did not remember (INT-07). **Quoted.**
- **Context (not counted):** INT-03 (kiryana) and INT-04 (ACCA student) also report 2-3 hours.

Step 12 did not ask owners what they spend in cash on bookkeeping, because none pay a bookkeeper. The next interview must ask what they would pay, and what they would do with the hours saved.

## First price per result

**$9 per closed month per shop (about PKR 2,500 at PKR 280 = USD 1).** **Guessed** (a proposal; no buyer has accepted it yet).

Basis: no owner pays a bookkeeper today, so the price must sit below the value of the 2-3 hours the work takes (quoted: INT-01, INT-02, INT-06). If an owner's time is worth PKR 1,000 an hour (**guessed**), 2.5 hours is about $8.93 (PKR 2,500) a month. The 6+ hour owner (INT-05) has more room. Price is not cost-plus: model calls are under 6 cents a month.

## Cost per job (one month, one shop)

All inputs are in `venture/toolkit/cost-model/model.ts` (`PRICES`, `TYPICAL_JOB`).

| Line | How it is worked out | Amount | Label |
|---|---|---|---|
| Categorizing transactions | 200 × (650 in, 54 out tokens) at $0.25 / $1.50 per 1M | $0.0487 | tokens **measured** (step 6 eval, gemini-3.1-flash-lite); 200 items **guessed**; prices **quoted** (list, read 2026-12-22) |
| Matching bank lines | plain code, no model | $0.00 | **measured** (no model call) |
| Chasing exceptions | 10 × (500 in, 150 out tokens) | $0.0035 | **guessed** |
| Preparing reports | 1 × (1,000 in, 400 out tokens) | $0.0009 | **guessed** |
| Runtime | 5 min × $0.00/min (Cloudflare Workers Free plan + Durable Objects free tier) | $0.00 | cost **measured** ($0 spent in step 18 run); 5 min duration **guessed** |
| Review | 30 min × $10/hour | $5.00 | **guessed** (not timed on a real job) |
| **Total cost per job** | | **$5.05** | |
| **Contribution I per job at $9** | price − total cost | **$3.95** | |
| Contribution I for one customer, one month | as above | **$3.95** | |

Model calls and runtime together are $0.053 a month; review is $5.00 of the $5.05 cost (99%). The work ran on the free tier and spent $0 in money; the cost table uses the paid list price for gemini-3.1-flash-lite to show what a paying customer would cover. Database work is measured separately in `venture/product/docs/cost-report.md` (91 SQL statements per small-shop job on the Neon free tier, $0).

## Sensitivity (each assumption halved and doubled)

| Assumption | Halved | Doubled | Contribution at $9 (base $3.95) |
|---|---|---|---|
| Review minutes (30) | +$2.50 | −$2.50 | $6.45 / $1.45 |
| Reviewer hourly cost ($10) | +$2.50 | −$5.00 | $6.45 / −$1.05 |
| Price per job ($9) | −$4.50 | +$9.00 | −$0.55 / $12.95 |
| Transactions (200) | +$0.024 | −$0.024 | $3.97 / $3.92 |
| Model price ($0.25 / $1.50 per 1M) | +$0.027 | −$0.027 | $3.97 / $3.91 |

## The line that matters most

**Review minutes** (with the reviewer's hourly cost, which sets the same $5.00 line). It is 99% of the cost. At $9 a month, a doubled review time cuts contribution to $1.45; a $20/hour reviewer turns it negative (−$1.05). Model price and transaction count barely move it.

**Question to ask in the next interview:** "If the month's books closed themselves, what would you do with the 2-3 hours? What would you pay per month for that?" Also ask how long the owner would spend checking the work, because review time is still a guess.

## Assumption labels (summary)

- **Measured:** tokens per bank-line categorization (step 6 eval, about 650 in and 54 out); matching is plain code with no model cost.
- **Quoted:** hours owners spend today (INT-01, INT-02, INT-06: 2-3 h; INT-05: 6+ h; INT-07: did not remember); INT-01, INT-02 and INT-07 do not pay a bookkeeper; Gemini 3.1 Flash-Lite list price, read 2026-12-22.
- **Measured (step 18):** runtime cost $0 on the free plan ($0 spent); Neon free tier $0, 91 SQL statements per small-shop job; approval waiting $0.
- **Guessed:** transactions per month (200); exceptions (10) and their tokens; reports (1) and their tokens; runtime duration (5 min, model turns live not measured); review time (30 min) and reviewer cost ($10/hour); the owner's time value (PKR 1,000/hour); the price itself ($9).
