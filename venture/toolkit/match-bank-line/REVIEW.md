# Review of match.ts

## Checklist

- [x] Does the code do only what the spec says? Yes. Matching, no guessing, no extra behaviour.
- [x] Did Claude change a test to make it pass? No. I wrote all thirteen tests by hand.
- [x] Is any case in the spec untested? No. Every numbered case in SPEC.md has a test.
- [x] Empty input: `matchBankLines([], ...)` returns `[]`. Tested.
- [x] Wrong type: TypeScript blocks it at compile time. No runtime check, which is fine for this step.
- [x] Huge list: the filter is O(lines x transactions). Fine for a small business; note it if lists grow.
- [x] Is there anything I cannot explain? No. Every branch is one rule from SPEC.md.

## Mistakes I caught

1. **Foreign currency was not checked.** My first version of the candidate filter left out
   `tx.currency !== businessCurrency`, so a foreign-currency transaction with the same
   amount and date could have matched a business-currency line. I added the check.
2. **A transaction could be claimed twice.** My first version returned the match before
   marking the transaction as used, so two lines with the same amount could both
   point at it. I moved `used.add(...)` to run before returning the result.
3. **Reference handling was too strict at first.** I first required both sides to carry
   a reference and to agree, which would reject a line that has no reference at all.
   The spec only requires agreement when both sides have one, so I changed the
   condition to `line.reference && tx.reference && line.reference !== tx.reference`.

## What I would ask about next

Whether a split payment should ever match partially. The spec says no, but a real
bookkeeper might want it. That is a decision for the domain expert, not for me.
