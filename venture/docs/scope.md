# Scope: Ledger Desk MVP

## What the MVP does

One month of books kept and closed for one small shop (clothing retailer, one to three outlets, Karachi):

1. Transactions in (bank lines, receipts, cash sales).
2. Categorized by the worker using the expert's approved rules (KSoR).
3. Matched to the bank (plain code, exact amount + date within 3 days).
4. Exceptions chased (unclear transactions explained to the owner in plain words).
5. Reports out (cash position, P&L for the month).
6. Signed by the accountant (owner review and sign-off by signed link).
7. Conversational interface: tell it an expense with a receipt photo; ask it a financial question answered from the books.

## What the MVP deliberately does not do

1. **Payroll.** No employee records, no salary calculations, no tax withholding. Reason: no pilot customer has asked for it; the slice is one month of books for one shop.
2. **Tax returns.** No tax filing, no tax calculations. Reason: requires a tax expert's rules, which we don't have yet. The KSoR covers bookkeeping, not tax.
3. **Multi-currency.** Only PKR. Reason: all pilot shops operate in PKR. No evidence of foreign-currency transactions.
4. **Second country.** Only Pakistan. Reason: no evidence of cross-border customers.
5. **Automated bank sync.** Bank lines are entered or uploaded, not pulled automatically. Reason: no pilot has asked for it; manual entry is simpler and testable.

## Evidence rule

A feature is added only when at least three pilot customers ask for it without being prompted. One request is logged; two is noted; three triggers a scope review. The founder decides; the co-founder argues.

## Refused feature (logged 2026-12-28)

- **Multi-currency support.** Requested by one pilot customer. Refused: only one request, below the three-customer threshold. Logged in decision-log.md. Reconsider if two more pilots ask unprompted.
