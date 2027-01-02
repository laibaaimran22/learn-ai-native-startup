# Ledger Desk product

Body of work: keeping the books for independent retailers with one to three shops.

## Pinned versions (do not change without a branch and a dev Durable Object first)

- agents: 0.35.x
- @earendil-works/pi-durable: 1.8.x
- @earendil-works/pi-ai: 1.8.x
- @openai/agents: 0.23.x

Pi 1.8's SQLite storage migrates to a new schema the first time it opens, one way. Never move a worker with stored conversations between Pi versions except on a dev branch first.

## The slice

One month of books kept and closed for one small shop: transactions in, categorized, matched to the bank, exceptions chased, reports out, signed by the accountant. Not payroll, not tax returns, not a second country. Those wait for evidence.

## Architecture: one core, two faces

- **Face 1 (standalone AI Worker):** one Durable Object per conversation, Pi Durable harness, Workflows for long jobs, Queues for async work. Runs the monthly close as a durable process.
- **Face 2 (MCP connector + apps):** same Worker, same core, reached through Claude and ChatGPT. Never duplicates a rule.
- **Shared core:** tenant module (company from signed-in user), Neon with forced row-level security, one Workflow per business process, role contract, replay-safe side effects (idempotency key saved with api.memo() before any outside call), skills, search by meaning, evals, paid check.

## Step 19 architecture decision

- Mechanism for each job: MonthlyClose is a Cloudflare Workflow with stable id `company-<companyId>-close-<yyyy-mm>` (hyphens, because Cloudflare rejects colons in instance ids). A single approval inside a conversation stays in the worker's Durable Object (step 18). Web events (bank feed/payment) arrive as signed webhooks (WEBHOOK_SECRET is a required secret; the route fails closed without it), are recorded in an outbox, and a consumer accepts each event once with an atomic claim (claim, handle, release on failure). The daily Cron Trigger starts each active company's close from `list_close_company_ids()` and consumes pending outbox events; a second run is safe because of the stable id and accept-once outbox. Budget, per-company/period locks and the stop switch live in one coordinator Durable Object per worker, reached via ctx.exports.Coordinator; the Workflow checks the stop switch before every new step and releases the lock and budget on a stop.
- Case file (SSoR): append-only records with origin (observed/confirmed/reported/inferred) assigned by the server and two times (valid-from, recorded-at); corrections are new records that supersede; decisions recorded before acting with KSoR versions (04, 10, 14) and DSoR evidence ids. case_records is append-only at the DB level (trigger + revoked UPDATE/DELETE).
- Coordinator is wired into the Workflow via ctx.exports.Coordinator (env.COORDINATOR is not present in this config style).
- **Three records (book's architecture):**
  - KSoR: expert's approved rules in venture/ksor/. The only source of rules. Cited by document and version.
  - SSoR: one append-only case file per matter (matters + case_records). Each claim has an origin the server assigns (observed, confirmed, reported, inferred) and two times. Corrections supersede.
  - DSoR: the governed door to the customer's own records. One port in src/dsor/ with swappable adapters. Every action passes identity, authority, rules, approval and evidence. No tool reads or writes customer data except through the door.

## Company always from the signed-in user

The customer company always comes from the signed-in user or the assignment, never from tool input, a document or the model. Forced row-level security on every Neon table.

## Dependencies to avoid

- No second language, host, harness, auth library or database without a maintainer asking.
- No direct database queries from tools. All customer-record access goes through the DSoR port in src/dsor/.
- No vendor API calls from tools. Adapters (native-neon, fake, then external) live behind the port.
- No @panaversity/dsor package (only schemas exist). Follow the specification, not a library.
- No ksor serve in the Worker (runs on Node, not Workers). The product indexes admitted documents itself.

## Trade-offs accepted

- Workers AI free tier covers the model at $0 for prototyping; may exhaust before the first paying customer.
- Pi Durable is experimental and changes in minor releases. Pinned versions. Upgrade on a branch first.
- The DSoR door adds a layer; tools never talk to databases or vendors directly. Worth it for multi-tenant safety and adapter swap.

## Commands

- Dev: `cf dev` from venture/product/ (with ClickToRun DLLs on PATH and CLOUDFLARE_ACCOUNT_ID set)
- Typecheck: `npx tsc --noEmit`
- Tests: `npx vitest run` (with CLOUDFLARE_ACCOUNT_ID set)
- Eval: `npm run eval` (needs GROQ_API_KEY in env)
- Deploy: `cf deploy` (after `cf workers secrets update` for each secret)

## Never

- Never commit secrets, personal details or customer data.
- Never write a customer's name in any file.
- Never let the model decide authority. Authority is checked in code.
- Never skip the DSoR door for customer data.
- Never invent evidence. Fabricated evidence fails a step.
- Never commit, push or tag. The learner does that in GitHub Desktop.

## Rules every session follows

- Read node_modules/@earendil-works/pi-durable/README.md before using any Pi API. Never guess an API.
- Tools with side effects save their idempotency key with api.memo() first. Keys never go in files.
- Use made-up data only. No real person's name, contact details or customer data in any file.
- No secrets in files. .dev.vars holds local secrets; production secrets go through `cf workers secrets update <NAME>`.
- The SDK worker uses Groq's free OpenAI-compatible endpoint (no paid OpenAI credit). Record this in the foundation memo.

## Where things live

- Spec: spec.md
- Pi worker: src/pi-worker.ts
- SDK worker: src/sdk-worker.ts
- Tests: test/
- Eval config: promptfooconfig.yaml
- Architecture: docs/architecture.md
- Scope: ../docs/scope.md
- Session template: docs/sessions/template.md

## How you work with me

You play three roles: my AI co-founder, my developer and my domain expert. You never invent evidence. Every decision and every commit is mine.
