# First price: Ledger Desk

## First price per result

**$50 per month per shop.** (guessed: no interviews yet; will be updated from interview data)

Basis: owners of small shops typically pay a part-time bookkeeper $50-$150 per month or lose a weekend to doing the books themselves. $50 is below what a bookkeeper charges and above the cost of one job. (guessed until interviews confirm)

## Cost per job (one month, one shop)

| Line | Amount | Label |
|---|---|---|
| Categorizing transactions | $0.90 | guessed (model prices free tier; tokens estimated) |
| Matching bank lines | $0.00 | measured (plain code, no model) |
| Chasing exceptions | $0.40 | guessed |
| Preparing reports | $0.90 | guessed |
| Runtime | $0.005 | guessed |
| Review (30 min at $20/hr) | $10.00 | guessed (review time not yet timed on a real job) |
| **Total cost per job** | **$12.21** | |
| **Contribution I per job** | **$37.79** | |

## Sensitivity

| Assumption | Halved | Doubled | Effect on contribution |
|---|---|---|---|
| Review minutes (30 min) | +$5.00 | -$10.00 | Largest effect |
| Model tokens per transaction | +$0.45 | -$0.90 | Small effect |
| Price per job ($50) | -$25.00 | +$50.00 | Large effect |
| Reviewer hourly cost ($20) | +$5.00 | -$10.00 | Large effect |

## The line that matters most

**Review minutes.** Review is $10.00 of the $12.21 total cost (82%). If review time doubles, contribution drops by $10.00. If review time is cut to 15 minutes, contribution rises by $5.00.

**Question to ask in the next interview:** "When you close a month, how long does it take you to check the work? What takes longest?"

## Assumption labels

- **Measured:** matching is plain code (no model cost).
- **Quoted:** none yet (no interviews completed).
- **Guessed:** everything else. All inputs are guesses until interviews or a prototype provide measurements.