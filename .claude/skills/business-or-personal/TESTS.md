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
