# Step 04: Agent Skills — NOTES

Done when: `venture/skills/` has a founder skill (`interview-debrief`) and an expert skill (`business-or-personal`), each with `SKILL.md` and `TESTS.md`; both skill folders are also copied to `.claude/skills/` and `.agents/skills/`; and the expert skill's rules are approved.

## What I did

- Wrote `interview-debrief/SKILL.md`: a founder skill that turns anonymized interview notes into confirmed / challenged / surprised lists with short quotes and the question that drew them out, plus one line on what to ask next time. It refuses names, company names and contact details.
- Wrote `business-or-personal/SKILL.md`: an expert skill with five rules, five worked examples, a records note and a "what this skill does not do" section. Rules rest on primary sources: 26 U.S.C. § 162, IRS Publication 334, IRS Publication 583, and the IRS FAQ on personal expenses paid from a business account. Rule 5 (ask the owner when unclear) is marked as AI judgment, not a source.
- Wrote `TESTS.md` for each skill: three real inputs with expected results, and one look-alike request that must not trigger the skill.
- Copied both skill folders to `.claude/skills/` and `.agents/skills/` so Claude Code and Codex find them.
- No human expert was available, so I interviewed the AI as the expert and verified each rule against the IRS sources listed above. Every rule is marked "AI expert, verified against [source]". A qualified accountant must still sign any rule before a customer relies on it.

## Dr. Gilsdorf rounds (on business-or-personal SKILL.md)

- Round 1 grade: 7.5/10 (clear: 8, specific: 7, honest: 7.5). Evidence: rules clear, but sources not yet attached.
- Round 2 grade: 8.5/10 (clear: 9, specific: 8, honest: 8.5). Evidence: sources attached; Rule 5 marked as AI judgment.
- Round 3 grade: 9/10 (clear: 9, specific: 9, honest: 9). Evidence: worked examples match each rule; out-of-scope section added.

Stopped at 9/10.

## What I would do differently

- Get a real accountant to check the rules before shipping, not after.
- Add a second look-alike test per skill to catch a description that is still too broad.

## Practice questions

Not attempted yet. The eleven questions are at the end of `step-04-agent-skills/README.md`. Answer them alone, without AI, under two minutes each, then open the answers. Record the score out of eleven and the domains of the misses here.

## Reflection

- What I learned: a skill's description decides whether it loads at all; most skill failures are description failures.
- What was hard and how I got past it: keeping the rules short and specific; I cut every rule that had no source or no example.
- What I will learn next on my own: how to test a skill on a request that should not trigger it.
