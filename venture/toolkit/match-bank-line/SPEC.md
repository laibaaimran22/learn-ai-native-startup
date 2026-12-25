# Spec: matchBankLines

## What it does

Given a list of bank lines and a list of recorded transactions, match each bank
line to the transaction it is the payment for, or say there is no match.
One transaction is used at most once.

## Inputs

- `lines`: bank lines, each with `id`, `date` (ISO `YYYY-MM-DD`), `amount` (number),
  `currency`, and an optional `reference`.
- `transactions`: recorded transactions, each with `id`, `date`, `amount`,
  `currency`, and an optional `reference`.
- `businessCurrency`: the currency the business keeps its books in.

## Rules

1. A line matches a transaction only when all of these hold:
   - the line's currency and the transaction's currency both equal `businessCurrency`;
   - the amounts are exactly equal;
   - the dates are within 3 days of each other;
   - if both sides carry a reference, the references are equal.
2. A transaction is used at most once. The first line in input order wins it.
3. If more than one transaction could match a line, the line is **ambiguous**
   and matches nothing. Guessing is not allowed.
4. A line whose currency is not `businessCurrency` matches nothing.
5. No match is returned as `txId: null` with a reason. Nothing is thrown.

## Output

One result per input line, in input order:

`{ lineId, txId, reason }` where `reason` is `matched`, `no match`,
`ambiguous`, or `currency mismatch`.

## Cases (at least these)

1. One line, one transaction, same amount and date → matched.
2. Amounts differ → no match.
3. Dates 3 days apart → matched; 4 days apart → no match.
4. Both references present and differ → no match; both present and equal → matched.
5. Two transactions with the same amount and date → ambiguous.
6. Two lines of 500 and one transaction of 1000 → both no match (split payment).
7. A refund line (-200) and a refund transaction (-200) → matched.
8. A line in a foreign currency → currency mismatch.
9. Two lines with the same amount and one transaction → first matched, second no match.
10. Empty line list → empty result list.
11. Empty transaction list → every line is no match.
