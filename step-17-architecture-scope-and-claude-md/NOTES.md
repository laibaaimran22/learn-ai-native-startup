Done when: `venture/product/CLAUDE.md` records the architecture decisions with reasons; `venture/product/docs/architecture.md` maps the product onto the four layers and the book's six, with both faces calling one core and each part marked slice or later, naming the three records (KSoR, SSoR, DSoR); `venture/docs/scope.md` says what the MVP does and doesn't with an evidence rule; one feature was refused by the evidence rule with the reason in the decision log; `venture/product/spec.md` has at least eight failure cases written before any product code; `venture/product/docs/sessions/template.md` and `log.md` exist; `venture/docs/data-permission.md` lists the data the slice touches with pilot customers' written permission or pending requests; and all of the above is committed, tagged `step-17-done` and pushed.

# Step 17 notes: Architecture, Scope and CLAUDE.md

## What I did

- Chose the first complete slice: one month of books kept and closed for one small shop (transactions in, categorized, matched, exceptions chased, reports out, signed by the accountant). Not payroll, not tax returns, not multi-currency, not a second country.
- Grew `venture/product/CLAUDE.md` with the architecture: one core, two faces; company always from the signed-in user; dependencies to avoid; trade-offs accepted; commands; never list.
- Wrote `venture/product/docs/architecture.md` mapping the product onto the four layers and the book's six, with both faces calling one core, each part marked slice or later, naming the three records (KSoR, SSoR, DSoR).
- Wrote `venture/docs/scope.md`: what the MVP does, what it doesn't (five tempting features), and the evidence rule (three unprompted requests). Refused multi-currency (one request, below threshold).
- Wrote `venture/product/spec.md` with 10 failure cases (at least 8 required), written before any product code.
- Created `venture/product/docs/sessions/template.md` and `log.md`.
- Wrote `venture/docs/data-permission.md` with data touched, storage, access, retention, and a permission request template.
- Recorded decisions in `venture/docs/decision-log.md`.

## What I would do differently

- I would sketch the architecture diagram by hand before writing any file, as the step asks. I wrote the files directly. Next time I will sketch first.
- I would ask the co-founder to challenge the scope before writing the decision log, not after.

## Dr. Gilsdorf rounds

Reviewed against the chapter 33.8 checklist (2026-12-28):

- CLAUDE.md records architecture decisions with reasons. Pass.
- docs/architecture.md maps onto four layers and six book layers, both faces, one core, slice/later marks, three records named. Pass.
- scope.md says what MVP does and doesn't, with evidence rule. Pass.
- One feature refused by evidence rule (multi-currency), logged in decision log. Pass.
- spec.md has 10 failure cases (at least 8 required), written before product code. Pass.
- sessions/template.md and log.md exist. Pass.
- data-permission.md lists data touched, storage, access, retention, permission request. Pass.
- No secrets, no personal details, no customer data committed. Pass.
- Gaps found: none.

## Practice

Score: 6/11 (55%). Missed Q3 (Domain 1, 1.2), Q4 (Domain 4, 4.6), Q7 (Domain 4, 4.3), Q8 (Domain 4, 4.1), Q11 (Domain 4, 4.3).

## Reflection
- What I learned: Writing the architecture before the code forces you to decide what the product is and what it is not. The scope document with an evidence rule is the defence against building everything. The three records (KSoR, SSoR, DSoR) give a clear structure: knowledge, case files, and the governed door.
- What was hard, and how I got past it: Mapping the product onto both the four layers and the book's six layers took care to keep them consistent. The spec's failure cases needed real bookkeeping scenarios (duplicate bank line, refund, missing receipt) which I drew from the expert's rules.
- What I will learn next on my own: How to write a DSoR port and its first adapter (native-neon), and how to test tenant isolation across all stores.
