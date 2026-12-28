# Vertical decision: Ledger Desk

Final (marked final at the Idea gate, 2026-12-28). Current route decision, held as a working hypothesis pending further evidence. See `idea-gate.md` section 3 for the gate decision: start as a service first, while the product sold stays software.

## 1. The body of work

Keeping the books for independent retailers with one to three shops, and closing them by the fifth working day of each month.

## 2. The eight tests

| # | Test | Score | Evidence |
| --- | --- | --- | --- |
| 1 | One body of work, not an industry | 2 | "Keeping the books for independent retailers with one to three shops, closing by the fifth working day" names one job for one buyer. |
| 2 | Recurs often enough to matter | 2 | Shops need bookkeeping every month to see profit or loss. (assertion; verify with an owner) |
| 3 | Costs the buyer real time or money today | 2 | Owners do the bookkeeping themselves, hire a part-time bookkeeper, or fall behind, so the work costs time or money. (assertion; verify with an owner) |
| 4 | A buyer with a budget can say yes without a committee | 2 | The shop owner is the budget holder and decides alone. (assertion; verify with an owner) |
| 5 | Reach at least twenty buyers in a month | 1 | I plan to meet 20 clothing-shop owners through the Pakistan Cloth Merchants Association (PCMA) in Karachi in one month. (plan, not evidence; verify access in step 11) |
| 6 | A person can check the output | 2 | A bookkeeper or the owner can check the books. (assertion; verify with an owner) |
| 7 | Get the data, with rights to use it | 1 | Open question for steps 9 and 12: will owners share their bank transactions, receipts and books, and with what rights? I do not know yet; I have not asked an owner. Proposed route: work at the shop to earn trust. |
| 8 | Committed domain expert, or AI as expert with route to signature | 1 | No expert on the team. Using AI as expert, with rules verified against primary sources. Named route to signature: the customer's own professional signs before the first pilot relies on the output (see `venture/docs/review-contract.md`). |

Total: 13 of 16. Tests 5, 7 and 8 are the weak ones.

Evidence status: scores 2 on tests 2, 3, 4 and 6 rest on my own statements, not on a source or a conversation. I must verify them with real owners in steps 9, 10 and 12. Score 1 on test 5 is a plan, score 1 on test 7 is an open question, and test 8 relies on the AI-expert route with no expert yet.

## 3. The beachhead

Owners of clothing shops with one to three outlets who are members of the Pakistan Cloth Merchants Association (PCMA) in Karachi. PCMA includes wholesalers and retailers, so I will filter for retail shops. I plan to reach them at PCMA meetings and through referrals from members, aiming for 20 in one month. Access to the member list and meetings is still to be confirmed before outreach. Source: PCMA website (http://pakistanclothmerchantsassociation.com/) and the TIPP trade association list (https://tipp.gov.pk/site/display/203).

## 4. Work or software

Decision: sell software (a tool the customer runs).

Reasons:
- Software scales: one tool, many users, more revenue.
- Finished work takes more of my time.
- This is my first time, so a simpler first product is safer.

What would change my mind:
- Customers prefer paying for a finished result (closed books) rather than a tool.
- The software cannot be checked by a human expert, so accountability is missing.
- Finished work proves easier to sell to the first buyers.

## 5. Claude's case against, and my answer

Strongest objection (from the sceptical investor): the buyer has no money and no urgency. An independent shop runs on thin margins; bookkeeping is a cost, not a growth lever.

My answer: many buyers do the bookkeeping themselves today, so it costs their time (test 3). The pitch is giving that time back, not selling growth. If no owner names bookkeeping as a top pain, this vertical fails.

## 6. The entry route (piggyback protocol pivot)

PPP four questions for the systems buyers already run (accounting tools, spreadsheets, email):

1. API maturity: partial. QuickBooks and Xero have stable APIs; spreadsheets and email do not.
2. Marketplace presence: yes for QuickBooks and Xero (QuickBooks App Store and Xero App Store); no for spreadsheets and email.
3. Fragmentation: high. Buyers use many different systems.
4. AI applicability: yes. Bookkeeping rules and the chart of accounts can be checked against a rule.

Route chosen (final at the Idea gate, 2026-12-28): native first. This is a working route decision based on the five interviews, not a proven market-wide conclusion. Build my own records first, then add QuickBooks and Xero adapters in step 45.

Reasons: buyers use many systems, including spreadsheets and email; starting native avoids a vendor review blocking the first pilot.

Checked at the gate against the recorded interviews: INT-06 records use of an unspecified tool for receipts and transactions; INT-07 records receipts kept in one place and working with a salesman. The combination of paper, Excel, a udhaar notebook, local accounting software or a POS is not established by the requested interview records. No interviewed owner named QuickBooks, Xero or any system with a public API and app store (INT-01 to INT-07). Native first is a working route supported by the lack of a named integration system in these five interviews, not by proven system diversity.

Sample limitations: five target-profile interviews, reached through a convenience group (a relative, nearby shops, referrals, phone calls). The systems owners described are their own; this sample does not establish what most target buyers use.

Revisit trigger (from `decision-log.md`, Step 7): reconsider the route if further evidence shows most target buyers use a system with a stable API, or if buyers prefer an integration-first approach.