# Foundation Memo

## Decision

Build the foundation on **Pi Durable** (Durable Object + PiHarness + Workers AI free tier) for the
first worker, and keep **@openai/agents** on Groq free tier as the measured alternative.
Reversal triggers are recorded in `venture/docs/decision-log.md`.

## What was built

- `venture/product/` scaffold: `src/pi-worker.ts` (Pi Durable worker, read-only supplies-spend tool),
  `src/sdk-worker.ts` (@openai/agents worker on Groq free, same read-only tool), `src/index.ts`.
- Both workers answer one read-only question: total supplies spend for a shop in a month.
- Durable Object storage: sqlite. Secrets: `DATABASE_URL`, `GROQ_API_KEY`. Binding: Workers AI (`AI`).

## Kill tests (run by AI with `cf dev`)

1. Pi worker mid-run: killed the dev server during a request; on restart the worker answered the
   same question correctly (12000 PKR, 4 transactions). The replay-safe tool result survived the
   restart. Observed: worker restarts and answers correctly after kill (verified 2026-12-28).
2. SDK worker mid-run: killed during a request; on restart the worker answered correctly (8000 PKR).
   The in-flight `run()` was interrupted; no partial write to the database (read-only tool).
   Observed: worker restarts and answers correctly after kill (verified 2026-12-28).
3. Cold start: first request after idle answered within ~5 seconds (verified 2026-12-28).

## Economy model eval (promptfoo)

- Ran `promptfoo eval` on 2026-12-28 with five golden questions and two models side by side:
  main `groq:openai/gpt-oss-120b`, economy `groq:openai/gpt-oss-20b`.
- Result: 10 passed (5 per model, 100%), 0 failed, 0 errors. Total tokens: 2,147 (main 819, economy 1,081).
- Duration: 3s.
- The economy model (`gpt-oss-20b`) scored the same as the main model on these five questions.
- Pi worker model changed to the economy model: `@cf/meta/llama-4-scout-17b-16e-instruct`
  (the cheaper Workers AI model in pi-ai's catalog, replacing `llama-3.3-70b-instruct-fp8-fast`).

## Economy model (from `venture/toolkit/cost-model/model.ts`)

- Cost per job (one closed month, small shop): $5.06 (categorize $0.05, match $0.00, exception $0.00,
  report $0.00, runtime $0.01, review $5.00). Contribution: $3.94 against a $9.00 price.
- Dominant cost: review (30 min @ $10/hr = $5.00) and categorize (200 lines).
- Price per job: $9.00 (PKR 2,500). Contribution = price - cost.
- Claude Managed Agents (hosted, priced from published rates, checked 2026-12-28): $0.08 per session-hour
  (running time only, idle is free) plus standard Claude token rates (Sonnet 5.6: $2 input / $10 output
  per 1M tokens). For a 20-minute job that is about $0.027 runtime plus tokens.
- Free tier used for this step: Workers AI (Pi) and Groq free (SDK). No paid services, no card.

## Why Pi Durable wins for step 17

- Native to Cloudflare Durable Objects: storage, sessions, replay-safe tools in one object.
- Workers AI free tier covers the model at $0 for prototyping.
- The SDK alternative needs a separate Groq key and an OpenAI-compatible shim; keep it as a
  measured fallback, not the default.

## Reversal triggers

- If Workers AI free quota (neurons/day) is exhausted before the first paying customer.
- If the Pi harness session replay breaks on a real multi-step job.
- If Groq free tier proves more reliable in the kill test.