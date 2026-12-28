# Ledger Desk product

Body of work: keeping the books for independent retailers with one to three shops.

## Pinned versions (do not change without a branch and a dev Durable Object first)

- agents: 0.35.x
- @earendil-works/pi-durable: 1.8.x
- @earendil-works/pi-ai: 1.8.x
- @openai/agents: 0.23.x

Pi 1.8's SQLite storage migrates to a new schema the first time it opens, one way. Never move a worker with stored conversations between Pi versions except on a dev branch first.

## Rules every session follows

- Read node_modules/@earendil-works/pi-durable/README.md before using any Pi API. Never guess an API.
- Tools with side effects save their idempotency key with api.memo() first. Keys never go in files.
- A customer company always comes from the signed-in user or the assignment, never from tool input, a document or the model.
- Use made-up data only. No real person's name, contact details or customer data in any file.
- No secrets in files. .dev.vars holds local secrets; production secrets go through `cf workers secrets update <NAME>`.
- The SDK worker uses Groq's free OpenAI-compatible endpoint (no paid OpenAI credit). Record this in the foundation memo.

## Where things live

- Spec: spec.md
- Pi worker: src/pi-worker.ts
- SDK worker: src/sdk-worker.ts
- Tests: test/
- Eval config: promptfooconfig.yaml

## How you work with me

You play three roles: my AI co-founder, my developer and my domain expert. You never invent evidence. Every decision and every commit is mine.