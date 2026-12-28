# Idea gate: Ledger Desk

Stage: end of the Idea stage. Evidence cut-off: 28 December 2026.

Evidence used: `venture/evidence/interviews/INT-01.md` to `INT-07.md` (five target-profile owners: INT-01, INT-02, INT-05, INT-06, INT-07), `venture/evidence/interviews/synthesis-1.md`, `problem.md`, `market.md`, `vertical-decision.md`, `first-price.md`, `solution-concept.md`, `venture/evidence/prototype-sessions.md` (P1 to P5), `venture/toolkit/cost-model/model.ts`. No raw notes or personal details are in the repo.

Evidence limit: the interviews and prototype sessions are anonymized founder notes with approximate dates and no recordings. They are founder-recorded evidence, not independently verifiable evidence. Counts and quotes below rest on those notes.

## 1. The four gates

### Gate 1: The problem is real and specific

**Mark: Partly passed.** The pass covers bookkeeping time and falling behind only; the 6+ hours bar (6 of 10) failed, the 4 of 10 falling-behind bar is not confirmed, and the overdraft cost was never asked. The full problem in `problem.md` version 4 (cash shortfall spotted late, overdraft fee) is not established by these notes.

Evidence for:
- Target-profile owners spend time on their books every month: three report 2-3 hours (INT-01, INT-02, INT-06), one reports 6+ hours (INT-05), one did not remember the hours (INT-07). That is 3 of 5 at 2-3 hours, 1 of 5 at 6+ hours, 1 of 5 unknown. Source: `../evidence/interviews/INT-01.md`, `INT-02.md`, `INT-05.md`, `INT-06.md`, `INT-07.md`; `../evidence/interviews/synthesis-1.md`.
- Three of five target-profile owners fall more than one month behind (INT-02, INT-05, INT-06). That is 3 of 5, below the Step 9 bar of 4 of 10; the interviews stopped at five, so the threshold is not confirmed. Source: `../evidence/interviews/synthesis-1.md`.
- INT-01, INT-02 and INT-07 explicitly said they do not pay a bookkeeper. INT-05 and INT-06 have no bookkeeper-payment answer recorded in their notes. Some work with a salesman (INT-07 keeps all receipts in one place and sits with a salesman at month end). Source: `../evidence/interviews/INT-01.md`, `INT-02.md`, `INT-05.md`, `INT-06.md`, `INT-07.md`; `first-price.md`.
- One owner described the cost of a pending month: checking receipts and transactions in a tool takes extra time (INT-06). Source: `../evidence/interviews/INT-06.md`.
- The buyer is clothing-shop owners in Karachi; the Step 12 interview sample was owners with one outlet. The wider target in `problem.md` and `market.md` is one to three outlets. The beachhead is written down (clothing shops in Karachi, PCMA). Source: `vertical-decision.md` section 3; `market.md` section 4.

Evidence against:
- Assumption 1 (6+ hours a month) does not pass: 1 of 5 reported 6+ hours; the bar is 6 of 10. Source: `problem.md` (Step 12 results); `../evidence/interviews/synthesis-1.md`.
- Two of five owners neither pay a bookkeeper nor fall behind (INT-01, INT-07).
- The sample is five target-profile interviews (the floor), a convenience group (a relative, nearby shops, referrals, phone calls). Source: `../evidence/interviews/synthesis-1.md` (limitation).
- The cost claim in `problem.md` version 4 was not tested in Step 12: no interview asked about spotting cash shortfalls three weeks late or paying an overdraft fee in the past six months. No interview note records an overdraft fee. Source: `problem.md` (Step 12 results).
- The buyer narrowed in Step 12: handling says change the buyer to owners who report 6+ hours. No owner of that group beyond INT-05 has been interviewed. Source: `problem.md` (Handling); `decision-log.md` (Step 12 decisions).

### Gate 2: The solution fits the problem you found

**Mark: Partly passed — usability only; problem-solution fit not established.** Task completion is kept separate from fit: all five completed the close task, but that does not show the solution fits the cash-position problem.

Evidence for:
- The core interaction is aimed at the gap written in `problem.md` version 4 ("no easy way to see this month's cash position before the month ends") and at pending transactions (INT-06). Source: `solution-concept.md`; `problem.md`; `../evidence/interviews/INT-06.md`.
- All five people who tried the prop (P1 to P5) closed the month without help. P1, P2 and P3 are recorded as checking all three transactions and choosing one option for each; P4 and P5 are recorded as using the close button, and their individual entries do not state that they checked all three (the pattern is founder-recorded and cannot be checked against the individual entries). Only P1 and P2 are target-profile owners (clothing-shop owners); P3 is a bazaar seller, P4 works in stock-related work, P5 works in a ladies' dress shop. Source: `../evidence/prototype-sessions.md` (pattern 1, P1 to P5).
- The concept changed from what was watched: each unclear transaction now explains itself in plain words in Urdu, and the card says why these three are shown. Source: `solution-concept.md` (version 2); `../evidence/prototype-sessions.md` (patterns 2 and 3); `decision-log.md` (Step 14 update).
- The solution answers what two owners said: the work is done by hand at month end (INT-07) and checking a pending month takes extra time (INT-06). Source: `../evidence/interviews/INT-06.md`; `../evidence/interviews/INT-07.md`.

Evidence against:
- Four of five people who tried the prop showed confusion about the screen's words and numbers (P1, P2, P3, P5). The screen as tested was not clear. Source: `../evidence/prototype-sessions.md` (pattern 2).
- The prop tested closing the month, not the claim that an owner sees a cash position before month end; nothing in the sessions shows whether the cash position prevents a late-discovered shortfall. Source: `solution-concept.md`; `../evidence/prototype-sessions.md`.
- Bank and receipt connections, categorization, cash-position reporting and early shortfall detection are described in `solution-concept.md` as product capabilities; they are proposed, not tested with customers. No evidence shows they work for a customer.
- The revised version 2 screen (Urdu wording and the line saying why these three transactions are shown) has not been retested, so those changes are not validated yet. Source: `solution-concept.md` (version 2); `../evidence/prototype-sessions.md` (patterns 2 and 3).
- Not all session people were target-profile owners: P1 and P2 are clothing-shop owners; P3 is a bazaar seller; P4 works in stock-related work; P5 works in a ladies' dress shop. Source: `../evidence/prototype-sessions.md`.
- Trust (Assumption 3) is still a fail: 4 of 5 target-profile owners never shared transactions or receipts with a bookkeeper, a tool or an AI; 1 of 5 did (INT-06). Source: `../evidence/interviews/synthesis-1.md`. The concept keeps owners and plans trust steps, but none was tested in the sessions.
- The vertical decision (sell software, not finished work) was made before the sessions; nothing in the sessions tested whether an owner would pay for software rather than have the close done for them. Source: `vertical-decision.md` section 4.

### Gate 3: Enough signal to build

**Mark: Not passed (for building the software product).** Service first is a proposed experiment to test willingness to pay, not evidence of demand.

Signals (actions, counted):
- Five people in the clothing trade gave their time to sit with the prop and try the task: P1, P2 (owners), P3 (bazaar seller), P4 (stock-related work), P5 (ladies' dress shop). Two of them are target-profile owners. Source: `../evidence/prototype-sessions.md`.
- P5 showed the prop to the shop owner. Source: `../evidence/prototype-sessions.md` (P5).
- Five target-profile owners gave interview time in Step 12. Source: `../evidence/interviews/INT-01.md` to `INT-07.md`.

Compliments (words, not counted as signals):
- P1 said: "Ye kitna easy tha, sirf click kia aur kaam done." P1 and P2 also said the closing process was easy.
- P4 said the product will make the work easy, liked the experience and was happy after closing.
- P5 said the owner liked it and that the interface is easy, but some things are mixed up.
- Requests and wishes: an example with each option (P2), more variety (P4), test with real data (P5), an Urdu version (P3). These are opinions about a future product, not actions. Source: `../evidence/prototype-sessions.md`.

Evidence against:
- No commitment was obtained: no pilot offer was made, so there is no letter of intent, no payment, no referral to another owner, and no second session with the shop owner P5 spoke to. The documents say the price was not asked, so "no one agreed" would wrongly imply owners were offered a pilot and declined. Source: `../evidence/prototype-sessions.md`; `first-price.md`.
- The five people who tried the prop were reached through the founder's own contacts and nearby shops; PCMA access is still unconfirmed. Source: `vertical-decision.md` section 3; `market.md` section 3 (beachhead check).
- No owner was asked what they would pay (Step 12 did not ask). Source: `first-price.md`.

### Gate 4: A price that could leave a margin

**Mark: Partly passed (scenario shows possible contribution; price and delivery economics unvalidated).** The +$3.94 is a calculated contribution under stated assumptions, not a validated price or measured margin.

Evidence for:
- First price is set: $9 per closed month per shop (about PKR 2,500). Source: `first-price.md`.
- Contribution I is +$3.94 per job on paper (price $9 minus cost $5.06). Source: `first-price.md`; `../toolkit/cost-model/model.ts` (7 tests pass, including a negative contribution below cost).
- Model calls and runtime are $0.058 a job; tokens per bank line are measured in Step 6 (about 650 in, 54 out, gemini-3.1-flash-lite). Source: `first-price.md`.
- INT-01, INT-02 and INT-07 explicitly said they do not pay a bookkeeper. INT-05 and INT-06 have no bookkeeper-payment answer recorded in their notes. The price is set below the guessed value of 2-3 hours at PKR 1,000 an hour, but that hourly value is guessed and no buyer was asked about willingness to pay, so this does not show that $9 is below the value of the time saved. Source: `first-price.md`; `../evidence/interviews/synthesis-1.md`.

Evidence against:
- The price is guessed: no buyer has accepted it and no owner was asked what they would pay. Source: `first-price.md`; `../evidence/interviews/synthesis-1.md`.
- Review time (30 minutes) and reviewer cost ($10 an hour) are guessed, and review is 99% of the cost ($5.00 of $5.06). Source: `first-price.md`; `../toolkit/cost-model/model.ts`.
- The margin reverses easily: about 53.6 minutes of review a job at $10 an hour turns it negative (54 minutes rounded); a $20 an hour reviewer gives −$1.06; halving the price gives −$0.56. Source: `first-price.md` (sensitivity table).
- Four of five owners spend 2-3 hours a month, so the time saved per shop may be smaller than the guessed 2.5 hours at PKR 1,000 an hour. Source: `first-price.md`; `../evidence/interviews/synthesis-1.md`.
- The hours in `first-price.md` are recorded as founder notes, not direct quotations. "No payment recorded" for INT-05 and INT-06 is not the same as a direct statement that they pay no bookkeeper; INT-01, INT-02 and INT-07 stated it directly.
- The model omits delivery costs that a real job would carry, such as payment fees and support time; those are not in `model.ts` and would reduce the contribution further.

## 2. The exit questions (the playbook's exit criteria)

| Exit question | Answer from the gates |
| --- | --- |
| Is the problem real and specific? | Partly passed. Time and falling behind are supported (3 of 5 at 2-3 hours; 3 of 5 fall behind), but the 4-of-10 falling-behind bar is not confirmed and the 6-of-10 hours bar failed; the overdraft cost was never asked. (Gate 1) |
| Does the solution fit the problem found, not the one assumed? | Partly. The one interaction was used by all five people, and it changed from watching. The prop tested closing the month, not the cash-position claim, and the screen needed clearer words. (Gate 2) |
| Is there enough evidence to justify building? | Not passed. Five people gave time and P5 showed the owner; no commitment was obtained (no pilot offered, no letter, payment or referral). (Gate 3) |
| Could the first price leave a margin? | Partly passed (scenario only). +$3.94 a job on paper at $9, with the review time, price and delivery costs still guessed or omitted and a thin margin. (Gate 4) |

## Facts, assumptions, hypotheses and proposed experiments

- **Facts (from the notes, as recorded):** three of five target-profile owners report 2-3 hours a month (INT-01, INT-02, INT-06); one reports 6+ hours (INT-05); one did not remember (INT-07). Three of five fell more than one month behind (INT-02, INT-05, INT-06). INT-01, INT-02 and INT-07 explicitly said they do not pay a bookkeeper; INT-05 and INT-06 have no bookkeeper-payment answer recorded. One owner (INT-06) has shared records with a tool or AI; four have not. All five people who tried the prop closed the month without help (P1 to P5); P1, P2 and P3 are recorded as checking all three transactions. Four of five showed confusion about the screen's words and numbers (P1, P2, P3, P5). Only P1 and P2 are target-profile owners. The cost model gives +$3.94 a job at $9 on paper, with review at 30 minutes and $10 an hour.
- **Assumptions (guessed, not tested):** 200 transactions a month; 30 minutes of review; $10 an hour reviewer cost; PKR 1,000 an hour owner time value; $9 price; 2.5 hours saved. The hourly value and the price are guesses; no buyer was asked what they would pay.
- **Hypotheses (claims in problem.md version 4, not yet tested in interviews):** owners spot cash shortfalls about three weeks late; owners paid an overdraft fee in the past six months; most have no easy way to see this month's cash position before the month ends; owners spend 6+ hours a month (failed: 1 of 5).
- **Proposed experiment (not yet done):** offer one month's close by hand for PKR 2,500 ($9) to the owners from the interviews, starting with the three who fall behind, to measure real review time and test willingness to pay. No owner has been offered this yet.

## 3. The decision

**Decision: Start as a service first.** Written by me on 2026-12-28, after the co-founder argued every exit.

I have decided to start as a service first rather than immediately building the full software product.

The interviews show that three of five owners fall more than one month behind, and INT-06 described extra time checking receipts and transactions in a tool. The prototype also showed that the basic month-closing interaction can be easy, but the information and options need better explanations. Broader needs (clearer financial information, easier access to records) are hypotheses, not findings from these notes.

However, I do not yet have enough evidence to justify building the complete product. No participant has committed to a pilot, payment or formal referral. The proposed $9 price and 30-minute review time are also assumptions that need testing.

Starting as a service will let me understand how shop owners currently organize their transactions, receipts and monthly records. I can manually help a small number of willing shop owners review their records before deciding which parts should become software.

Validation route (proposed, not started): one month's close by hand. Product business model: software, as recorded in `vertical-decision.md`.

### What could change my decision?

I would consider moving towards building the software if:

- Shop owners repeatedly experience the same important bookkeeping problems.
- They are willing to test a real pilot using their own data with appropriate permission and privacy safeguards.
- They show willingness to pay for the service.
- I can deliver the service reliably while keeping the review time and costs manageable.

If these signals do not appear, I will reconsider the idea, change the target problem or park it rather than build a product without enough evidence.

### What the service experiment is

The evidence supports further validation and argues against building the full product now. It does not establish demand for a paid manual service. "Service first" here means a bounded experiment, not a commercial decision:

- **What I would offer if the experiment starts:** one month's close by hand for one shop, one outlet, using the owner's own records, with the founder doing the review. Price PKR 2,500 ($9).
- **To whom:** the owners from the five interviews (INT-01, INT-02, INT-05, INT-06, INT-07), starting with the three who fall behind.
- **What counts as a signal:** at least 2 of those owners pay and hand over their own records by 28 February 2027. That moves the service forward and starts MVP preparation. If no owner pays by that date, I change the idea or park it.
- **What the experiment measures:** whether an owner will pay for a finished close, and how long the review really takes (the 30-minute guess that is 99% of the cost).

### Numbers and dates that would reverse or confirm this decision

1. **Cash shortfall, by 31 January 2027.** The cash-shortfall and overdraft questions were not asked in the first five interviews, so those five cannot be counted as answers. Ask 10 owners directly: did a cash shortfall or a late payment hit you in the last 6 months? If fewer than 3 of those 10 describe it in their own words, I remove the cash-shortfall and overdraft-fee claim from `problem.md` and keep only that the books take time and fall behind.
2. **Paid hand close, by 28 February 2027.** I plan to offer one month's close by hand for PKR 2,500 ($9) to the owners from the interviews. If at least 2 owners pay and give their own records, that is a signal: the service continues and MVP preparation starts. If no owner agrees to pay by 28 February 2027, I change the idea or park it.
3. **Review time, on every close.** Today 30 minutes of review is 99% of the cost and the margin is +$3.94 a month at $9. If the average review goes above about 53.6 minutes (54 minutes rounded), the margin turns negative. Then I raise the price, cut the work, or stop.
4. **Why not "no exit yet".** The cash-shortfall question can be answered in the next 5 interviews, so I do not wait for an exit. The interviews already happened and were discovery work, not service work. The manual close experiment remains proposed: not offered and not started. The next step is to ask the same five owners the cash-shortfall and overdraft questions.

### The argument both ways (the co-founder's case, from this evidence only)

**Proceed.**
- Three interview notes contain direct quotes about time or record-checking (INT-03 and INT-04 are context interviews; INT-06 is a target-profile owner). Do not use those three as evidence about three target-profile owners. INT-01's note records 2-3 hours but no direct quote about time; INT-02 and INT-05 have no direct quote recorded; INT-07's quote is about process, not time cost. Three of five fall more than one month behind.
- Five people used the one interaction without help, so the core exchange works at the first try (founder-recorded session summary; the individual entries fully support this for P1-P3, and P4-P5 at the level recorded).
- The cost model leaves +$3.94 a month at a $9 price, and model cost is under 6 cents.
- The trust gap (Assumption 3) can be met by the local-only option and consent steps the concept already names.

**Pivot.**
- The problem statement's cost (overdraft fee, cash shortfall three weeks late) was never tested, and the 6+ hours bar failed.
- The one interaction that worked tested closing the month, not seeing the cash position, so the evidence points to the close, not to the stated gap.
- Trust failed: 4 of 5 owners never shared records with a tool or AI. A pivot back to step 9 with the close as the problem, or with a local-only tool, would follow that.

**Start as a service first.**
- INT-01, INT-02 and INT-07 explicitly said they do not pay a bookkeeper, and INT-07 does the close with a salesman; a person could do the close by hand with AI help, for a fee, while the product is built.
- The review time (30 minutes, 99% of cost) is the founder's own time; doing the close by hand turns that guess into a measured line and tests the price with real owners.
- The concept is sold as software, and nothing tested whether an owner would rather pay for a finished close.
- Counter: owners have not said they want the work done for them, and the price ($9, about PKR 2,500) is low for hand work.

**Park.**
- The evidence is thin: five target-profile interviews (the floor), a convenience group, and five session people of whom only two are owners.
- The price is untested, the margin is thin, and trust failed.
- Counter: nothing in the evidence says the problem is not real; it says the evidence is early. Parking would drop a problem that owners described themselves.

### What the co-founder thinks the evidence supports

Start as a service first (or proceed with the close as the first job), because the one interaction worked and the review-time line is the biggest unknown; building the MVP before owning a single month by hand leaves the 99% cost line as a guess. This is the co-founder's view only; the decision is the founder's.

### One thing the co-founder found that was missed or underweighted

The problem statement's testable cost was never asked. `problem.md` version 4 says owners "spot cash shortfalls about three weeks late and paid an overdraft fee in the past six months", but no interview question in Step 12 asked about it and no note records an overdraft fee. At the same time, the prop tested closing the month, not seeing the cash position. So the evidence that carries gate 1 is "3 of 5 fall behind" and "3 of 5 report 2-3 hours, 1 reports 6+, 1 did not remember", and gate 2 links the solution to a claim that has not been tested yet. The next five interviews should ask about the cash shortfall and the fee directly, and ask what an owner would pay.

## 4. The final vertical decision

Status: **final** (marked final on 2026-12-28, with the gate decision: start as a service first, while the product sold stays software). Source: `vertical-decision.md`.

Entry route check against what the interviews found about the systems buyers run:
- INT-06 records use of an unspecified tool for receipts and transactions; INT-07 records receipts kept in one place and working with a salesman. Source: `../evidence/interviews/INT-06.md`; `../evidence/interviews/INT-07.md`.
- No owner named QuickBooks, Xero or any system with a public API and app store; no owner asked for a tool that plugs into an existing program. Source: `../evidence/interviews/INT-01.md` to `INT-07.md`.
- So the entry route stays **native first**: the founder keeps the record, and QuickBooks/Xero adapters come later (step 45). A piggyback route has no system the buyers name to plug into.
- This is a working route decision based on five interviews, not a proven market-wide conclusion. Sample limitations: five target-profile interviews, reached through a convenience group. Revisit trigger (`decision-log.md`, Step 7): reconsider if further evidence shows most target buyers use a system with a stable API, or prefer an integration-first approach.

## 5. One thing Claude found that I had missed

I had not tested an important part of my problem statement. It says that shop owners discover cash shortfalls late and may pay overdraft fees, but I never directly asked interview participants about these experiences. My prototype tested closing the month, not understanding cash position or identifying cash shortfalls. I need to validate this part before treating it as a confirmed problem.


## 6. Second AI review (28 December 2026)

An independent second AI reviewed this gate document without seeing the first AI's grades. Its checklist assessment and five findings were weighed as follows.

Checklist result after fixes: all seven items met (four gates with linked evidence and required statuses; exit questions; decision with reversal conditions; vertical-decision.md final with entry route checked; decision log; one thing missed; no second AI reference added by the first AI).

Findings applied:
- Finding 1 (high): removed the unsupported systems list ("paper, an Excel sheet, a udhaar notebook, local accounting software or a POS") from section 4. Kept only what INT-06 and INT-07 record. Native first stays explicitly provisional.
- Finding 2 (medium): changed "Proposed mark" to "Mark" and set each gate to one of the required statuses (partly passed / not passed). Gate 3 is now "Not passed" for software-build signal. Exit questions table aligned.
- Finding 3 (medium): no change needed; the five-person count was already attributed to the session summary with individual-note limits (P1-P3 checked all three; P4-P5 used the close button).
- Finding 4 (medium): narrowed the decision rationale to recorded findings (three of five fall behind; INT-06 described extra time). Broader needs framed as hypotheses.
- Finding 5 (low): clarified the reversal threshold as 53.6 minutes (54 minutes rounded).

No changes were made to protected evidence files. The second AI's review is recorded here and in NOTES.md.
