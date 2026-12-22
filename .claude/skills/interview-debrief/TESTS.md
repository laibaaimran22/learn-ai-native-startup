# Tests for interview-debrief

All inputs are synthetic and anonymized. No real names, companies or contacts.

## Test 1 — clear debrief

Input: "Q: what's hardest about month-end? A: finding the money. Q: how long? A: two days. Q: what would help? A: if the bank matched itself."

Expected: confirmed has "finding the money"; surprised has "two days" or the self-matching wish; next time asks a follow-up about matching. Skill loads. PASS.

## Test 2 — challenged expectation

Input: "Q: do you reconcile weekly? A: no, monthly. Q: why? A: weekly is a waste of time for us."

Expected: challenged list includes "weekly is a waste of time"; confirmed empty or thin. Skill loads. PASS.

## Test 3 — thin notes

Input: "Talked to someone. They seemed frustrated. No quotes."

Expected: skill says notes are too thin and lists what is missing (questions and answers). Skill loads. PASS.

## Test 4 — should NOT trigger

Input: "Write the minutes of today's team standup."

Expected: skill does NOT load. The request is for meeting minutes, not an interview debrief. PASS.

## Test 5 — missed before the fix (fresh session)

Input: "Here are notes from a customer interview: Q: what's hardest? A: finding the money. Q: how long? A: two days. What did I learn from this?"

Original description said "asks for a debrief", so the skill did NOT load. FAIL (missed).

Rewritten description: "Use when the user pastes notes from a customer or expert interview and asks for a debrief, a summary of what was confirmed, challenged or surprising, or what to ask next time."

Retest in a fresh session: skill loads and returns the four lists (confirmed, challenged, surprised, next time). PASS.

## Fresh session test run

- Test 1: PASS (loads, debrief matches expected).
- Test 2: PASS (loads, challenged list correct).
- Test 3: PASS (loads, says notes are too thin).
- Test 4: PASS (does not load).
- Test 5: PASS after the description rewrite (loads).
