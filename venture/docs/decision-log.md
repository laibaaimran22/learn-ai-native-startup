# Decision log

## Step 00 update (2026-12-25)

- Weekly time. Options: keep 6–9 hours per week vs change to 10–15 hours per week (the value already in `venture/docs/founders.md`). Who decided: me. Why: I rechecked Step 00 and I can give 10–15 hours a week; 6–9 was below the about-10-hour recommendation. Evidence: `step-00-readiness-check/NOTES.md`, `venture/founder-bio.md`, `venture/docs/founders.md`. What would change it: my available time changing again; I will record it here and revisit the beachhead and scope.

## Step 14 decisions (2026-12-22)

- Core interaction. Options: show the full month's report vs show only the cash position and three unclear transactions vs show a chat that asks questions. Who decided: me, with the AI as co-founder. Why: the cash position answers "no way to see this month's cash position before the month ends" and the three questions are the one exchange the solution depends on; a full report is MVP work. Evidence: `venture/docs/solution-concept.md`. What would change it: five sessions showing owners need something else first.
- Prop form. Options: a single web page vs a Claude artifact vs a script on sample files. Who decided: me, with the AI as co-founder. Why: a single page runs on a phone with no install and is easiest to hand to an owner in a session. Evidence: `venture/prototype/README.md`. What would change it: sessions showing owners prefer a different form.

## Step 13 decisions (2026-12-22)

- First price. Options: $50 per month per shop vs $100 per month vs price after interviews. Who decided: me. Why: $50 is below what a bookkeeper charges and above the cost of one job, so there is a margin. Evidence: `venture/docs/first-price.md`. What would change it: interviews showing owners spend more or less than $50 on bookkeeping today.
- Cost model inputs. Options: guess all inputs now vs wait for interviews. Who decided: me. Why: a guessed model with labels is better than no model; guesses will be replaced by measurements in steps 16 and 18. Evidence: `venture/toolkit/cost-model/model.ts`. What would change it: interview data or prototype measurements.

## Step 5 decisions (2026-12-22)

- Cloud setup on the free tier. Options: free plan with a billing notification vs paid plan with a card; observability on vs off. Who decided: me. Why: I use no paid services and no card, so I set a free billing alert at 50,000 worker requests and left observability off to avoid extra charges. Evidence: `step-05-the-cloud-in-an-afternoon/NOTES.md`, `venture/toolkit/cloud-afternoon/CLEANUP.md`. What would change it: real customer data or traffic that needs a paid plan; I will set a spending limit first.

## Step 11 decisions (2026-12-22)

- Target profile priority. Options: reach all shop owners at once vs start with trade group members. Who decided: me. Why: trade group members are easiest to reach, trust each other, and a referral from one opens the next. Evidence: `venture/docs/discovery/target-profile.md`. What would change it: finding a faster route to twenty owners outside the trade group.
- Interview guide audit. Options: keep original questions vs accept all rewrites. Who decided: me. Why: all ten rewrites made questions more past-focused and less leading. Evidence: `venture/docs/discovery/interview-guide.md`. What would change it: pilot interviews showing a rewrite confuses people.

## Step 10 decisions (2026-12-22)

- Market size headline. Options: use the largest number found ($23B global market) vs smallest defensible ($600K SOM). Who decided: me, with the AI as co-founder. Why: a small honest number builds trust; a large top-down number is a guess. Evidence: `venture/docs/market.md` section 3. What would change it: interviews showing higher spend per shop.
- Target valuation. Options: $1B venture scale vs $50M strong company. Who decided: me. Why: one market can't carry $1B; $50M is honest for a solo founder. Evidence: `venture/docs/market.md` section 6. What would change it: first 100 paying customers proving faster growth.
- Verdict. Options: venture-scale market vs strong profitable company in smaller market vs change market. Who decided: me. Why: the evidence shows one market can't carry the target; expansion path exists but unproven. Evidence: `venture/docs/market.md` section 6. What would change it: interviews or first sales showing a bigger reachable market.

## Step 9 decisions (2026-12-22)

- Problem hypothesis. Options: keep it broad ("small businesses hate bookkeeping") vs narrow and testable (owners of 1-3 shops, 6-10 hours/month, spot cash shortfalls 3 weeks late, paid overdraft fee). Who decided: me, with the AI as co-founder. Why: a narrow, testable statement tells me whom to interview and what would make me stop. Evidence: `venture/docs/problem.md`. What would change it: interviews showing the problem is rare, mild or already solved.
- Riskiest assumptions. Options: many assumptions vs three. Who decided: me. Why: three is enough to test in ten interviews; more would dilute focus. Evidence: `venture/docs/problem.md`. What would change it: an expert or customer pointing to a bigger risk.
- Devil's advocate. Options: accept the argument and pivot vs record it and keep going. Who decided: me. Why: the argument raised real risks (trust in AI, narrow market) but the overdraft fee gives a concrete cost to test. Evidence: `venture/docs/problem.md`. What would change it: interviews showing owners do not feel the pain.

| Date | Decision | Options considered | Who decided | Why | Evidence | What would change it |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-12 | Venture: Ledger Desk (working name) | Default venture vs own idea | me | Beginner; no tested idea yet; academy recommends Ledger Desk first | Step 00 checks A-D | A tested problem of my own after step 51 |
| 2026-12-13 | Expert method captured as a skill: rules with examples and a source for each, with unclear cases marked "needs review" | Skill with rules vs a lookup list of past verdicts vs general accounting principles | me, with the AI interviewed as the expert; rules 1–4, rule 5's recordkeeping part and the records note verified against IRS FAQ, 26 U.S.C. § 162, IRS Pub 334, IRS Pub 583 and IRS "What kind of records should I keep" (checked by me on 16 Dec 2026); rule 5's "ask the owner, do not guess" is AI judgment | A lookup list breaks on the first new case; general principles are not this method; rules with sources are checkable and versionable | venture/skills/business-or-personal/SKILL.md; sources listed in the skill | A real accountant reviews and signs the rules before any customer relies on them |
| 2026-12-13 | Founder skill for interviews: interview-debrief (turns anonymized interview notes into confirmed, challenged and surprised lists with short quotes) | interview-debrief vs competitor-teardown | me | Customer interviews start in step 12, so a repeatable debrief of anonymized notes is the more useful founder skill now | venture/skills/interview-debrief/SKILL.md; TESTS.md | A need to tear down competitors before step 12 |
| 2026-12-13 | Match rule: a line matches one transaction by exact amount, date within 3 days, and matching references when both sides have one; more than one candidate is ambiguous and matches nothing | Exact match only vs fuzzy amount vs partial/split matching | me | A wrong match posts the wrong payment to a bank line; exact amounts and a 3-day window are what a bookkeeper checks first; guessing on ties is unsafe | SPEC.md; 13 tests pass | A real customer's pilot showing that partial payments are common, which would need a new spec and new tests |
| 2026-12-13 | Model route for the worker: a free OpenAI-shaped API (Google AI Studio, Gemini), through one small provider file | Paid Anthropic key vs free Groq/Gemini key vs recorded answers only | me | No paid services; the loop, caps and trace stay the same, and the trace records which model ran | Step 2 README; docs/quratulain-zero-cost-ai-workflow.md; 4 tests pass including the provider test | A real customer's data, which needs a paid key with a spending limit and a provider that does not train on it |
| 2026-12-13 | First tiny worker: task "suggest a category for a bank line", one tool `lookupCategories` returning a made-up chart of accounts | One broad worker (whole monthly close) vs one small task vs a chat helper with no tool | me | A small task with one fact the model must look up shows the loop, the caps and the trace in one readable run | Step 2 README; made-up bakery data | A real customer's bank line in a pilot, which changes the tool's categories and its approval step |
| 2026-12-22 | Step 1 co-founder interview done: first customer type is a clothing shop; five-line summary and three biggest unknowns recorded below | Answer ten co-founder questions vs leave the interview open | me | The venture's answers must be mine, not the AI's, and they must stay marked as estimates until real customers are asked | My interview answers in the Step 1 session, confirmed by me on 2026-12-22 | Real customer conversations in steps 11 and 12, which turn estimates into evidence |

## Co-founder interview (Step 1, 2026-12-22)

Confirmed by me on 2026-12-22.

Summary (five lines):
1. The venture stays Ledger Desk (working name). The first customer will be a clothing shop. I dropped the school idea.
2. I have seen my family's clothing business accounts work, but I have not done the work myself. So my problem list is an estimate, not evidence.
3. Three problems I estimate: daily sales are not recorded clearly, credit (udhaar) accounts go wrong, and the month-end close takes too much time. This is still only an estimate.
4. What I bring: family experience and a habit of learning. If a shop-owner says "we do it ourselves", I will say: mistakes can happen, so it is better to verify.
5. Price is not fixed yet. I want to charge according to the work needed.

Three biggest unknowns:
1. Will my family's business or any clothing shop really become the first customer? (My answer: I do not know yet.)
2. I do not know the full bookkeeping work yet.
3. I do not know yet what a customer will pay. "As much as the work requires" is not a price yet.

My three biggest fears: finding a customer is hard, a mistake in the accounts, and technical things feeling hard.

All of these are estimates from my own experience. No customer has been asked yet.

## Step 8 decisions (2026-12-22)

- Founding pair. Options: find a partner now vs work solo with a committed expert. Who decided: me. Why: no partner or expert is available yet, so I work solo and use the AI-as-expert route, recording each rule as "AI expert, verified against [source]". Evidence: `venture/docs/founders.md`. What would change it: a committed expert joining and re-approving the twenty rules.
- Approval authority for the knowledge record. Options: human:expert vs human:founder. Who decided: me. Why: no expert yet, so I am the approval authority for `knowledge/rules/` until one joins. Evidence: `venture/ksor/.ksor/governance.yaml`. What would change it: a qualified person joining and becoming the approval authority.
- Review contract. Options: sign now as founder vs wait for an expert. Who decided: me. Why: I signed version 1 as founder, naming who must sign before a customer relies on the worker. Evidence: `venture/docs/review-contract.md`. What would change it: a committed expert signing version 2.

## Step 7 decisions (2026-12-22)

- Body of work. Options: stay with Ledger Desk (bookkeeping for small retailers) vs choose my own vertical. Who decided: me. Why: I know the retail shop context and can reach owners. Evidence: `venture/docs/vertical-decision.md` section 1. What would change it: an expert or customer pointing to a better vertical.
- Beachhead. Options: one area's single-shop owners (A) vs owners who buy from the same supplier (B) vs owners in a trade group (C). Who decided: me. Why: a trade group is the narrowest group I can reach and win first. Evidence: `venture/docs/vertical-decision.md` section 3. What would change it: finding a faster route to twenty owners.
- Business model. Options: sell finished work (priced per close) vs sell software (a tool the customer runs). Who decided: me. Why: software scales to more users and costs less of my time; I am new, so a simpler first product is safer. Evidence: `venture/docs/vertical-decision.md` section 4. What would change it: customers preferring to pay for a finished result, or software that cannot be checked by an expert.
- Entry route (PPP). Options: piggyback first vs native first. Who decided: me. Why: buyers' systems have stable APIs and marketplaces (QuickBooks, Xero), so piggyback first there; native first for spreadsheet and email users. Evidence: `venture/docs/vertical-decision.md` section 6. What would change it: new evidence about the vendors or the customers.

## Step 6 decisions (2026-12-22)

- Eval judge model. Options: `gemini-3.5-flash-lite` (free tier, same family as one worker), `gemini-3-flash-preview` (503 UNAVAILABLE on this key), `gemini-2.5-flash` (retired for new users). Who decided: me, with the co-founder. Why: only the lite model answered reliably on the free tier on 22 December 2026. Evidence: `venture/toolkit/tiny-worker/eval-report.md`. What would change it: a free or paid model that is stronger and available, so the judge is not from the same family as the worker.
- Model for the worker. Options: `gemini-3.5-flash-lite` ($0.000332 a job) vs `gemini-3.1-flash-lite` ($0.000246 a job). Who decided: me, on the founder's delegation on 22 Dec 2026. Why: both scored 15/15 on the main set and 5/5 on the held-out set; the cheaper one costs about 26% less per job, so I chose `gemini-3.1-flash-lite` for the worker. The choice must be re-checked against a real customer's jobs and the quality bar I set in instruction 6. Evidence: `venture/toolkit/tiny-worker/eval-report.md`. What would change it: a real customer's jobs or a quality bar I set later.
- Golden-set expected answers. Options: leave them empty for a human expert vs fill them from the made-up chart. Who decided: me, the founder, with the AI acting as expert (no human expert available), on 22 Dec 2026. Why: no expert is available, so I used the academy's no-human-expert route and had the AI fill `expected` from the `usedFor` words in `src/tools.ts`, which I then checked against the mapping table in `step-06-measure-an-ai-worker/NOTES.md`. Recorded as "AI expert, verified against `src/tools.ts`". Evidence: `venture/toolkit/tiny-worker/golden/cases.jsonl`, `step-06-measure-an-ai-worker/NOTES.md`. What would change it: a real accountant reviewing the categories before any customer relies on them.
