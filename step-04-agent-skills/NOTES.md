# Step 04: Agent Skills — NOTES

Done when: `venture/skills/` has a founder skill (`interview-debrief`) and an expert skill (`business-or-personal`), each with `SKILL.md` and `TESTS.md`; both skill folders are also copied to `.claude/skills/` and `.agents/skills/`; and the expert skill's rules are approved.

Route: On my own
Hours: in class 0 · at home 4 · with real people 0 · total 4

## What I did

- Wrote `interview-debrief/SKILL.md`: a founder skill that turns anonymized interview notes into confirmed / challenged / surprised lists with short quotes and the question that drew them out, plus one line on what to ask next time. It refuses names, company names and contact details.
- Wrote `business-or-personal/SKILL.md`: an expert skill with five rules, five worked examples, a records note and a "what this skill does not do" section. Rules rest on primary sources: 26 U.S.C. § 162, IRS Publication 334, IRS Publication 583, the IRS "What kind of records should I keep" page, and the IRS FAQ on personal expenses paid from a business account. In Rule 5 (no business purpose and no receipt → needs review), the recordkeeping part is verified against IRS Publication 583 and IRS "What kind of records should I keep"; asking the owner instead of guessing is marked as AI judgment.
- Wrote `TESTS.md` for each skill: three real inputs with expected results, and look-alike requests that must not trigger the skill.
- Copied both skill folders to `.claude/skills/` and `.agents/skills/` so Claude Code and Codex find them.
- Fixed `interview-debrief/TESTS.md`: recorded a missed input (notes without the word "debrief"), rewrote the description, and retested in a fresh session until it loads. Fresh session test run recorded for both skills.
- Updated `business-or-personal` description to exclude tax advice and deductibility; added a non-trigger test for a tax-advice input.
- No human expert was available, so I interviewed the AI as the expert. I checked all the sourced rules myself. Rules 1 and 4 are marked "AI expert, verified against IRS FAQ, Income & Expenses 1 (checked by me on 16 Dec 2026)". Rule 2 is marked "AI expert, verified against 26 U.S.C. § 162 and IRS Publication 334, ch. 8 (checked by me on 16 Dec 2026)". Rule 3 is marked "AI expert, verified against IRS Publication 334, ch. 8 (checked by me on 16 Dec 2026)" for the split; the note to record the basis for the split is AI judgment. The records note and Rule 5 are marked "AI expert, verified against IRS Publication 583 and IRS, 'What kind of records should I keep' (checked by me on 16 Dec 2026)". In Rule 5, asking the owner instead of guessing is AI judgment and has no source. A qualified accountant must still sign any rule before a customer relies on it.

## Dr. Gilsdorf rounds (on business-or-personal SKILL.md)

- Round 1 grade: 7.5/10 (clear: 8, specific: 7, honest: 7.5). Evidence: rules clear, but sources not yet attached.
- Round 2 grade: 8.5/10 (clear: 9, specific: 8, honest: 8.5). Evidence: sources attached; Rule 5 marked as AI judgment.
- Round 3 grade: 9/10 (clear: 9, specific: 9, honest: 9). Evidence: worked examples match each rule; out-of-scope section added.

Stopped at 9/10.

## What I would do differently

- Get a real accountant to check the rules before shipping, not after.
- Add a second look-alike test per skill to catch a description that is still too broad.

## Practice questions

Score: 8/11. Missed Q4, Q10 and Q11, all Domain 4 (Building Universal AI Applications, 4.2 How AI Workers, Skills and MCP Work). Re-read the Key concepts and What you will build sections.

Answers given: 1d, 2b, 3c, 4b,d, 5c, 6d, 7a, 8c, 9d, 10a, 11a.

- Q4 partial: got B right but missed A (a check that must always run belongs in a hook or automated check, not a skill; live data comes through a connector/tool, not a skill). Re-read the "Which piece, when" section.
- Q10 miss: skills turn an expert's judgment into versioned files that every agent follows, so the know-how stays when a person leaves. Re-read the Key concepts section.
- Q11 miss: the look-alike request catches a description so broad that the skill loads for work it wasn't written for. Re-read What you will build.

## Reflection

- What I learned: a skill's description decides whether it loads at all; most skill failures are description failures.
- What was hard and how I got past it: keeping the rules short and specific; I cut every rule that had no source or no example.
- What I will learn next on my own: how to test a skill on a request that should not trigger it.
