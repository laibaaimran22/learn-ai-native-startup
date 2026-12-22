# Step 01: Your Founder Workspace — NOTES

Done when: my venture/ folder exists with CLAUDE.md, AGENTS.md, docs/decision-log.md, evidence/, and founder-bio.md; I have read a diff and committed it myself; Claude has no permission to commit or push.

## What I did

- Created venture/ skeleton: CLAUDE.md, AGENTS.md, docs/decision-log.md, evidence/.gitkeep, founder-bio.md.
- Chose default venture: Ledger Desk (working name).
- First decision log entry recorded.
- Founder bio went through 3 Dr. Gilsdorf rounds (grades 6, 8, 8.5).

## Dr. Gilsdorf grades (founder bio), with evidence

- Round 1: 6/10 (clear 6, specific 5, honest 7). Evidence: the bio said who I am and which venture I chose; it was vague about customers and my working hours.
- Round 2: 8/10 (clear 8, specific 7, honest 9). What changed: I added my hours (3 to 4 a week, 3pm to 6pm), the zero budget, my solo status, and that I have no customer evidence yet.
- Round 3: 8.5/10 (clear 9, specific 8, honest 9). What changed: I said plainly what I bring and what is missing (no revenue, no pilot, no coding background, no Claude Code or Codex license).
- Stopped at 8.5/10. Next step for the bio: add real customer evidence when I have it (steps 11 and 12).
- After Step 00 was corrected, I updated the bio facts: weekly hours changed from 3–4 to 6–9, and the tool plan changed from "no Codex license" to "ChatGPT free plan with Codex". I added that I use an AI expert for now and am still looking for a qualified accountant. I did not run a new grading round for these fact changes; the grades above are for the earlier version.

## Permissions

Checked on 2026-12-22. I ran the step's permission prompt in the Codex app in a new session. This is Codex's real answer.

- Session access: workspace-write. Codex can read files across the filesystem. It can write only inside `C:\dev\learn-ai-native-startup` and the temporary folders in its session settings. A write outside those places needs an approval request. Network access is restricted.
- Codex read `AGENTS.md` and this step's README. Those files say builds and tests may run without asking; installs, deletes and deploys need approval; the AI never commits or pushes.
- Git commit and git push: Codex said it could not run either **in that task**, because my prompt said not to run Git write commands. The session's filesystem settings do not block git commit or git push by themselves. The repo instructions give those actions to the founder.

So, in this session:
- Codex may run without asking: read files, and edit or write files inside the workspace (source: its answer above).
- Codex must ask before: writing outside the workspace or temp folders (source: its answer above); installing, deleting or deploying (source: repo instructions, as Codex quoted them).
- Codex can never commit or push: **NOT ENFORCED by the session settings.** It did not commit only because the prompt told it not to. This is an instruction, not a missing permission.

Checked again on 2026-12-22 with a second prompt in the Codex app, asking how to set the permissions. Codex answered:
- The app can allow reads and edits in this repository, and ask for approval when a command needs access beyond the workspace.
- The app's normal permission controls do **not** provide a guaranteed switch that blocks only `git commit` and `git push`. Approval settings decide when Codex pauses; they are not a list of blocked commands.
- A hard technical block would need an external control, such as a restricted Git wrapper or an environment policy. Codex could not inspect my app screen from its session.

So the Step 1 checklist item "Claude has no permission to commit or push" is **PARTIAL / NOT ENFORCED**: the rule is in `AGENTS.md` and in the session prompt, but the Codex app does not block those commands by itself.

**My decision (2026-12-22, mine, option A):** I accept the rule as an instruction only. `AGENTS.md` and the session prompt state it, and I review and commit every change in GitHub Desktop myself. I did not add an external block such as a Git hook. I am recording this limit honestly: in the Codex app the commit/push rule is an instruction, not a technical permission block.

## What I would do differently

- Write the founder bio before the venture choice, so the bio pushes the choice instead of describing it afterwards.
- Add the decision log entry on the same day as the decision, not later.

## Practice questions

Score: 8/11. Missed: Q1, Q3, Q7 — all Domain 1 (The AI-Native Founder's Toolkit, 1.1 Working with an AI Teammate Under Human Control). Re-read: Key concepts section. Answered alone, without AI, before opening the answers.

## Reflection

- What I learned: How to set up a founder workspace and keep a decision log.
- What was hard and how I got past it: New terms like fork, clone, diff; I asked for plain explanations.
- What I will learn next on my own: Basic Git actions in GitHub Desktop.
