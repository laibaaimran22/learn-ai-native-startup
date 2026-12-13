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
