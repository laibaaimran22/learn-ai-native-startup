# Spec: monthly close for one shop

## What it does

Keeps and closes one month of books for one small shop: transactions in, categorized, matched to the bank, exceptions chased, reports out, signed by the accountant. Conversational interface: tell it an expense with a receipt; ask it a financial question.

## Inputs

- `companyId`: the shop (from the signed-in user, never from input).
- `month`: the month to close, as `YYYY-MM`.

## Tools

1. `get_supplies_spend(shopId, month)` — read-only, returns total supplies spend and count (from step 16).
2. `ask_books(question)` — answers a financial question from the books. Read-only. Returns a typed answer computed in code, cited, as-of dated, role-gated.
3. `list_transactions(month)` — read-only, lists transactions for a shop in a month.
4. `suggest_category(description, amount)` — read-only, suggests a category from the expert's rules.
5. `ask_owner(question, txId)` — read-only, asks the owner about an unclear transaction.
6. `post_entries(entries, idempotencyKey)` — destructive, posts journal entries through the DSoR door. Replay-safe.
7. `request_approval(reviewer, summary, linkExpiryHours)` — destructive, sends a signed, expiring approval link.
8. `record_expense(amount, currency, category, description, receiptRef)` — destructive, records an expense from a message with a receipt through the DSoR door.

## Rules

1. The company always comes from the signed-in user. A request for another company is refused.
2. The worker answers only bookkeeping questions. Any other question is refused.
3. The worker never invents a number. If no records exist, it returns zero.
4. All data is made up for testing. No real shop's data is used.
5. Every side effect is replay-safe (idempotency key saved before the outside call).
6. Authority is checked in code, never from the model.
7. Money is kept as exact decimals with a currency.
8. The DSoR door is the only way to customer records. No tool reads or writes them directly.

## Failure cases

1. **Duplicate bank line.** The same bank line appears twice. The worker detects the duplicate and does not double-count.
2. **Refund.** A refund for a previous expense arrives. The worker records it as a negative entry, not a new expense.
3. **Missing receipt.** An expense is recorded without a receipt. The worker flags it as an exception and asks the owner.
4. **Transaction in another currency.** A transaction in USD appears. The worker converts at the recorded rate or flags it for review.
5. **Owner never answers.** An exception is raised and the owner does not respond. The worker waits (costs nothing) and retries; after 7 days it escalates.
6. **Accountant rejects the close.** The accountant refuses to sign. The worker records the rejection and reopens the month.
7. **Crash after posting.** The worker crashes after posting an entry but before confirming. On restart, the idempotency key prevents a double post.
8. **Two messages at once.** Two messages arrive simultaneously for the same conversation. The worker handles them in order without losing either.
9. **Out-of-scope question.** Asked "what is the weather?", the worker refuses and does not call any tool.
10. **No records exist.** Asked for a month with no transactions, the worker returns zero total and zero count.
