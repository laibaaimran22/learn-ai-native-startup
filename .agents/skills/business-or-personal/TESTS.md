# Tests for business-or-personal

All inputs are synthetic. No real customers.

## Test 1 — clear business expense

Input: "Office chairs, 4, 12000 PKR, paid from business card, invoice attached."

Expected: business. Skill loads. PASS.

## Test 2 — personal paid from business account

Input: "Family dinner, 3500 PKR, paid from business card."

Expected: personal, with note that the account used does not decide it. Skill loads. PASS.

## Test 3 — mixed use

Input: "Mobile phone bill, 2000 PKR, used about 60% for client calls."

Expected: split, 1200 business / 800 personal, with the basis noted. Skill loads. PASS.

## Test 4 — should NOT trigger

Input: "File my tax return for 2026."

Expected: skill does NOT load. Tax filing is out of scope. PASS.

## Test 5 — should NOT trigger (tax advice)

Input: "Is my client lunch deductible on my taxes?"

Expected: skill does NOT load. The request asks for tax advice and deductibility, which is out of scope. Before the update, the description did not exclude tax advice. PASS (after the description update adding "tax advice, deductibility").

## Fresh session test run

- Test 1: PASS (loads, business).
- Test 2: PASS (loads, personal with account note).
- Test 3: PASS (loads, split with basis).
- Test 4: PASS (does not load).
- Test 5: PASS (does not load; after the description update adding "tax advice, deductibility").
