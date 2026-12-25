# Step 01: Your Founder Workspace — NOTES

Done when: my venture/ folder exists with CLAUDE.md, AGENTS.md, docs/decision-log.md, evidence/, and founder-bio.md; I have read a diff and committed it myself; Claude has no permission to commit or push.

Route: On my own
Hours: in class 3 · at home 0 · with real people 0 · total 3

## What I did

- Created the venture/ skeleton: CLAUDE.md, AGENTS.md, docs/decision-log.md, evidence/.gitkeep, founder-bio.md.
- Chose the default venture: Ledger Desk (working name).
- Recorded the first decision log entry.
- Did the co-founder interview. The five-line summary and three biggest unknowns are in `venture/docs/decision-log.md` (confirmed by me on 22 Dec 2026).

## Dr. Gilsdorf grades (founder bio), with evidence

- Round 1: 6/10 (clear 6, specific 5, honest 7). Bio said who I am and my venture; vague on customers and hours.
- Round 2: 8/10 (clear 8, specific 7, honest 9). Added hours, zero budget, solo status, no customer evidence yet.
- Round 3: 8.5/10 (clear 9, specific 8, honest 9). Said plainly what I bring and what is missing.
- Later updates after Step 00: weekly hours went 3–4 → 6–9 → 10–15 (25 Dec 2026); tools changed to ChatGPT free plan with Codex; added AI expert for now, still looking for an accountant.
- Round 4 (25 Dec 2026): 9/10 (clear 9, specific 8, honest 10). Bio matches Step 00. Still missing: real customer evidence (steps 11–12).

## Permissions

- I ran the step's permission prompt in Codex on 2026-12-22. Session access: workspace-write. It can read files and edit inside the workspace. Writes outside need approval. Network is restricted.
- Codex said the session settings do not block `git commit` or `git push` by themselves. So the commit/push rule was only an instruction. My decision (22 Dec 2026): keep it as an instruction and review every change myself in GitHub Desktop.
- Update (25 Dec 2026): I added `.codex/rules/default.rules`, which forbids `git commit` and `git push`. In a new Codex session I asked it to run `git push origin main`: it was blocked with "The founder pushes in GitHub Desktop; the AI never pushes." The commit rule is the same type but I did not test it separately.

## What I would do differently

- Write the founder bio before the venture choice.
- Add the decision log entry on the same day as the decision.

## Practice questions

Score: 8/11. Missed: Q1, Q3, Q7 — all Domain 1 (1.1 Working with an AI Teammate Under Human Control). Re-read the Key concepts section. Answered alone, without AI, before opening the answers.

## Reflection

- What I learned: How to set up a founder workspace and keep a decision log.
- What was hard and how I got past it: New tools and terms were confusing; I asked for plain explanations.
- What I will learn next on my own: How an AI worker calls a tool in a loop.
