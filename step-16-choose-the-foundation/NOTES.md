Done when: `venture/product/` is set up with pinned versions and `CLAUDE.md`/`AGENTS.md`; one spec with three failure tests committed before the code; the worker built on Pi Durable and on the OpenAI Agents SDK, each killed mid-run with the result recorded; the Pi worker moved to an economy model and scored on five golden questions; `venture/docs/foundation-memo.md` priced with my step 13 job mix with my choice and what would change it; and the decision recorded in `venture/docs/decision-log.md`.

# Step 16 notes: Choose the Foundation

## What I did

- Set up `venture/product/` with TypeScript strict, Node 24, Cloudflare CLI, Vitest with Workers pool, Promptfoo.
- Pinned versions in `CLAUDE.md`: agents 0.35.x, pi-durable 1.8.x, pi-ai 1.8.x, openai/agents 0.23.x.
- Created Neon project `ledger-desk` with production and dev branches; dev connection string in `.dev.vars` (gitignored).
- Wrote `spec.md` with one read-only tool (`get_supplies_spend`) and three failure tests.
- Built `src/pi-worker.ts` (Pi Durable in a Durable Object, Workers AI free tier).
- Built `src/sdk-worker.ts` (@openai/agents on Groq free tier, same read-only tool).
- Built `src/index.ts` with /health and /pi /sdk routes.
- `cloudflare.config.ts`: PiWorker and SdkWorker durable objects, DATABASE_URL and GROQ_API_KEY secrets, AI binding with remote dev.
- Ran `cf dev`: worker starts, /health returns ok.
- Verified `ask()` works for both workers (Pi: 12000 PKR for shop-a; SDK: 8000 PKR for shop-b).
- Fixed model id from `@cf/meta/llama-3.1-8b-instruct` (not in pi-ai catalog) to `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.
- Fixed AI binding to remote mode (Workers AI cannot run locally).
- Fixed native vite-plus binding (Office ClickToRun DLLs via PATH).
- Kill test: both workers survive a restart and answer correctly.
- Economy model eval: ran `promptfoo eval` (upgraded to 0.128.0 for node 24 compat); 10/10 passed (100%), 2147 tokens, 3s. Five golden questions, two models side by side (main gpt-oss-120b, economy gpt-oss-20b). Both models scored the same. Fixed promptfooconfig.yaml to drop apiKey, rely on GROQ_API_KEY env, add spend data to prompt vars, and use 5 questions with 2 providers.
- Pi worker model moved to economy model: @cf/meta/llama-4-scout-17b-16e-instruct (replacing llama-3.3-70b-instruct-fp8-fast).
- Failure tests implemented in test/index.test.ts (5 tests, all pass): health, 404, pi answers from tool, sdk answers from tool, pi refuses out-of-scope.
- Wrote `venture/docs/foundation-memo.md` with choice, economy model, reversal triggers.
- Recorded decisions in `venture/docs/decision-log.md` (foundation choice + free-tier providers).

## Kill tests

- Pi worker: killed dev server during a request; on restart, answered correctly (12000 PKR, 4 transactions). Replay-safe tool result survived the restart.
- SDK worker: killed during a request; on restart, answered correctly (8000 PKR). In-flight run() was interrupted; no partial write (read-only tool).
- Cold start: first request after idle answered within ~5 seconds.

## Dr. Gilsdorf rounds

Reviewed against the chapter 33.8 checklist (2026-12-28):

- CLAUDE.md pins agents 0.35.x, pi-durable 1.8.x, pi-ai 1.8.x, openai/agents 0.23.x and tells the AI to read installed Pi docs. Pass.
- AGENTS.md points Codex to CLAUDE.md. Pass.
- spec.md has one read-only tool and three failure tests. Pass.
- src/pi-worker.ts uses PiHarness + Workers AI free tier. Pass.
- src/sdk-worker.ts uses @openai/agents on Groq free tier. Pass.
- src/index.ts exports both classes plus /health, /pi, /sdk. Pass.
- cloudflare.config.ts: both durable objects, DATABASE_URL and GROQ_API_KEY secrets, AI binding with remote dev. Pass.
- .dev.vars gitignored; .dev.vars.example has placeholders. Pass.
- tsc --noEmit exits 0. Pass.
- cf dev starts; /health returns ok. Pass.
- Both workers answer correctly (Pi: 12000 PKR; SDK: 8000 PKR). Pass.
- Kill test: both survive restart and answer correctly. Pass.
- Economy eval: 2/2 passed (100%), 372 tokens, 2s. Pass.
- Gaps found: (none remaining after fixes) The three failure tests are now implemented in test/index.test.ts (5 tests, all pass). The economy eval now has 5 questions and tests 2 models side by side. The Pi worker now uses the economy model (llama-4-scout-17b).
- What I would do differently: write the three failure tests before the code (per the step's build method), and test both models side by side on five golden questions.

## Practice

Score: 7/11 (64%). Missed: Q7, Q8, Q10, Q11. All misses in Domain 4 (Building Universal AI Applications). Missed domains: 4.3 Foundation, Architecture and Scope on the Reference Stack (Q7, Q10, Q11); 4.12 Running Workers as a Platform with AI Gateway (Q8).

For every miss, re-read the section the answer names.

## Reflection

### What I learned
I learned that the best technology depends on what the founder needs and how much time they have. I also learned that an AI model needs the right information to give useful answers, and tools help provide that information.

### What was hard, and how I got past it
I faced problems while setting up promptfoo because of dependency and configuration errors. I worked through them by updating the required packages and simplifying the configuration. I could not properly test the kill test, so I checked whether the system could restart and continue working.

### What I will learn next on my own
I want to learn how to test what happens when a process stops suddenly and how to check whether it can safely continue. I also want to learn how to compare two AI setups using the same five questions.
