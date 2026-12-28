# Spec: suppliesSpend worker

## What it does

Answers one question for a shop owner: "What did this shop spend on supplies last month?" It reads made-up records for that shop and month, and returns a total spend on supplies with the count of matching transactions. It changes nothing outside itself.

## Inputs

- `shopId`: the shop to look up (comes from the signed-in company, not from the question).
- `month`: the month to look up, as `YYYY-MM`.

## Tool

One read-only tool: `getSuppliesSpend(shopId, month)`.

- Returns: `{ total: number, count: number, currency: "PKR" }`.
- Reads only. No writes, no side effects, no external calls.

## Rules

1. The shop and month come from the request, but the shop must match the signed-in company. A request for another shop is refused.
2. The worker answers only the supplies-spend question. Any other question is refused.
3. The worker never invents a number. If no records exist, it returns zero total and zero count.
4. All data is made up for testing. No real shop's data is used.

## Failure tests

1. **Answers from the tool.** Given made-up records for shop A in 2026-11, the worker returns the correct total and count.
2. **Refuses a question outside its job.** Asked "what is the weather?", the worker refuses and does not call the tool.
3. **Survives being killed mid-run.** Killed after the tool returns but before the answer is sent, the worker restarts and still gives the correct answer without calling the tool a second time (Pi Durable). On the OpenAI Agents SDK it may lose the run and start again; record what happens.