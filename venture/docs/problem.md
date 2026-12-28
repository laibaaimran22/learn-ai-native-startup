# Problem statement: Ledger Desk

## Version 1 (draft)

Owners of clothing shops with one to three outlets in Karachi, Pakistan spend six to ten hours a month on their books, pay a part-time bookkeeper or fall months behind, and find out about cash problems too late.

### Who
Owners of clothing shops with one to three outlets in Karachi, Pakistan.

### How often
Six to ten hours a month on their books.

### How badly
They pay a part-time bookkeeper or fall months behind, and find out about cash problems too late.

### What they do now
They do the books themselves, hire a part-time bookkeeper, or fall behind. Some use spreadsheets. Some use nothing.

---

## Version 2 (sharpened)

Owners of clothing shops with one to three outlets in Karachi, Pakistan spend six to ten hours a month on their books. They spot cash shortfalls about three weeks late and paid an overdraft fee in the past six months.

### What changed
- "Find out about cash problems too late" became "spot cash shortfalls about three weeks late, and paid an overdraft fee in the past six months." This is testable: an owner can confirm or deny each part from their own recent past.

---

## Version 3 (sharpened)

Owners of clothing shops with one to three outlets in Karachi, Pakistan spend six to ten hours a month on their books. They spot cash shortfalls about three weeks late and paid an overdraft fee in the past six months. They do the books themselves, hire a part-time bookkeeper, or fall behind.

### What changed
- Added "what they do now" as a separate sentence. This makes the current alternative explicit and testable.

---

## Version 4 (final)

Owners of clothing shops with one to three outlets in Karachi, Pakistan spend six to ten hours a month on their books. They spot cash shortfalls about three weeks late and paid an overdraft fee in the past six months. They do the books themselves, hire a part-time bookkeeper, or fall behind. They use paper, Excel, a udhaar notebook, local accounting software, or a POS. Most of them have no easy way to see this month's cash position before the month ends.

### What changed
- Added the current tools they use, and changed the last sentence to a testable claim: "Most of them have no easy way to see this month's cash position before the month ends." This states the gap the product fills, in testable terms.

---

## Version history

| Version | What changed |
|---|---|
| 1 | First draft |
| 2 | "Too late" became "spot cash shortfalls about three weeks late, paid an overdraft fee in the past six months" |
| 3 | Added "what they do now" as a separate sentence |
| 4 | Added current tools, and changed the gap to "most have no easy way to see this month's cash position before the month ends" |

---

## Riskiest assumptions

### Assumption 1: Owners spend 6+ hours a month on their books
- What must be true: At least 6 of 10 owners report spending 6 or more hours a month on bookkeeping.
- Interview question: "Tell me about the last time you did your books. How long did it take?"
- Kill criterion: if fewer than 6 of 10 owners report 6 or more hours a month, change the buyer or the problem.

### Assumption 2: Owners pay for help today or fall behind
- What must be true: At least 4 of 10 owners either pay a bookkeeper or have fallen more than one month behind.
- Interview question: "What did you do the last time your books were behind? Did you pay someone, or let it slide?"
- Kill criterion: if fewer than 4 of 10 owners either pay a bookkeeper or have fallen more than one month behind, reconsider whether the problem is urgent enough to pay for.

### Assumption 3: Owners trust AI with their books
- What must be true: At least 6 of 10 owners would let an AI tool read their bank transactions and receipts.
- Interview question: "Walk me through the last time you shared bank transactions or receipts with a bookkeeper or tool. What made you comfortable?"
- Kill criterion: if fewer than 6 of 10 owners would let an AI tool read their bank transactions and receipts, pivot to a local-only tool or sell to bookkeepers instead of owners.

---

## The case against

### Claude's devil's advocate argument

The problem may not be worth solving. Most small shop owners already have a bookkeeper or an accountant. Those who fall behind may not care enough to pay for a fix. The market may be too small: clothing shops with one to three outlets in Karachi are a narrow group. And AI reading bank data may scare owners away. The product could be a solution looking for a problem.

### What I changed because of this argument

- Added "paid an overdraft fee in the past six months" to make the cost concrete and testable.
- Added assumption 3 (trust in AI) as a riskiest assumption, because the argument raised it.

### What I chose not to change

- I kept the narrow buyer (clothing shops with one to three outlets in Karachi). A narrow buyer is easier to interview and easier to reach. Widening it now would make the hypothesis untestable.
- I kept the focus on cash visibility. The argument said owners may not care, but the overdraft fee gives a concrete cost to test against.

---

## Step 9 results (10 written answers collected through a relative)

These came as written answers to my questions, sent through a relative on WhatsApp. No anonymized notes or debriefs were kept for them.

- Assumption 1 (6+ hours a month): 1 of 10 clearly reported 6+ hours; 3 reported 2-3 hours; 6 were unclear. Result: not enough evidence to pass; follow-up needed on exact hours.
- Assumption 2 (pay a bookkeeper or fall more than one month behind): 4-5 of 10 either let it slide or fell behind. Result: pass.
- Assumption 3 (would let an AI tool read bank transactions and receipts): 1 of 10 had shared with a bookkeeper; 0 with a tool or AI. Result: fail.

## Step 12 results (7 interviews: 5 in target profile, 2 context)

- Target profile (clothing-shop owners, 1 outlet): INT-01, INT-02, INT-05, INT-06, INT-07.
- Context (not in target profile): INT-03 (kiryana store owner), INT-04 (ACCA student, not a working bookkeeper).

Using the five target-profile interviews only:

- Assumption 1 (6+ hours a month): 1 of 5 clearly reported 6+ hours (INT-05); 3 reported 2-3 hours (INT-01, INT-02, INT-06); 1 did not remember (INT-07). Result: not enough evidence to pass; the five-interview floor is met.
- Assumption 2 (pay a bookkeeper or fall more than one month behind): 3 of 5 fell more than one month behind (INT-02, INT-05, INT-06); 0 paid a bookkeeper. Result: pass on these 5 (the bar is 4 of 10).
- Assumption 3 (would let an AI tool read bank transactions and receipts): 1 of 5 had shared with a tool or AI (INT-06); 4 of 5 never shared with a bookkeeper, tool or AI. Result: fail (the bar is 6 of 10).
- Context only (not counted): INT-03 (kiryana store) reported 2-3 hours and neither paid nor fell behind; INT-04 (ACCA student) reported 2-3 hours and said records check takes longest when receipts are missing.

Note: anonymized notes are in `venture/evidence/interviews/INT-01.md` to `INT-07.md`. Raw notes stay outside the repo.

Handling: Assumption 1 -> change buyer to owners who report 6+ hours and follow up exact hours. Assumption 3 -> keep owners, build trust (local-only option and clear consent steps).
