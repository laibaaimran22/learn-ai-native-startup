# Ledger Desk tiny worker

One agent loop for Ledger Desk: one tool, a turn cap, a dollar cap, and a trace of every call.
All data is made up. No key is needed for the tests.

## Files, one line each

- `package.json` — the project, its scripts and its three packages.
- `tsconfig.json` — TypeScript in strict mode, no build step; Node 24 runs the `.ts` files.
- `.env.example` — the key names and placeholders. Copy it to `.env`; `.env` is git-ignored.
- `src/types.ts` — the shapes between the loop, the model and the tools.
- `src/job.ts` — the system prompt, the task text and the parser for `CODE:` and `REASON:`.
- `src/pricing.ts` — the per-million token prices and the cost of one call, in cents.
- `src/tools.ts` — `lookupCategories`, the one Ledger Desk tool, with a typed input schema.
- `src/loop.ts` — the agent loop: the model call, the tool run, the two caps and the trace.
- `src/providers.ts` — the two model routes: Anthropic's API, and the free Gemini API.
- `src/run.ts` — the real run: uses the first key it finds, then writes `trace.json`.

- `src/testing/recorded.ts` — reads a fixture and replays it as the model. No key, no network.
- `fixtures/live-run.json` — the answers from one real Gemini run; the first test replays them.
- `fixtures/answer-then-stop.json` — a hand-written run in the same shape, used by the dollar-cap test.
- `fixtures/keeps-asking.json` — a made-up model that never answers, for the turn-cap test.
- `test/loop.test.ts` — three tests: tool called once, turn cap, dollar cap.
- `test/providers.test.ts` — one test: the free OpenAI-shaped route sends our tool and reads back a tool call, with a fake network.
- `trace.json` — the trace of one real run. It appears after `npm run run`.

## The eval (step 6)

- `golden/cases.jsonl` — 20 made-up bakery bank lines: 15 common, 3 awkward, 2 costly to get wrong. Each has an `expected` code; 5 cases are `held_out`.
- `eval/cases.ts` — reads the golden set and builds the Promptfoo tests: a JavaScript code check for `CODE:`, and a `llm-rubric` judge for `REASON:` only.
- `eval/tests-main.ts`, `eval/tests-heldout.ts` — the 15 main cases and the 5 held-out cases.
- `provider.ts` — Promptfoo custom provider: runs the tiny worker on one bank line with a Gemini model and returns its answer with its token use.
- `promptfooconfig.yaml`, `promptfooconfig.heldout.yaml` — the two runs: `gemini-3.5-flash-lite` and the cheaper `gemini-3.1-flash-lite` side by side, one judge from the free tier.
- `scripts/report.mjs` — turns the two result files into `eval-report.md` (score, failures, cost per case and per job).
- `eval-report.md` — the report of the last run.

## Commands

```bash
npm install     # or: bun install
npm test        # the four tests, with no key and no network
npm run typecheck
npm run run     # one real run; needs a key in .env

bun run eval          # step 6: 15 main cases on two models, writes eval/main-results.json
bun run eval:heldout  # step 6: 5 held-out cases on two models, writes eval/heldout-results.json
bun run report        # step 6: writes eval-report.md
```

The eval uses the same free `GEMINI_API_KEY`. The judge grades the reason only; the category is checked in code. Cost in the report uses the published paid prices (in `src/pricing.ts`, read 22 December 2026); on the free tier the money spent is $0.

## Which key

The run picks the first key it finds in `.env`:

| Key | Cost | Where |
| --- | --- | --- |
| `GEMINI_API_KEY` | free tier, no card | aistudio.google.com |
| `GROQ_API_KEY` | free, about 1,000 requests a day | console.groq.com |
| `OPENROUTER_API_KEY` | free models, about 50 requests a day | openrouter.ai |
| `ANTHROPIC_API_KEY` | paid, a few cents a run | platform.claude.com |

A free run still counts tokens, but the money is zero. On a free key the five-cent cap can never trigger, so the five-turn cap is your stop. That is honest, and it goes in the notes.

## The six words

- **Model** — reads text and writes text. Gemini (`gemini-3.5-flash-lite`, free tier) is the model here for now.
- **Token** — a small piece of text (a chunk of a word, a number or punctuation). The model reads and writes in tokens. On the free tier the money cost is $0, but tokens are still counted.
- **Tool** — our own code, run only when the model asks. It is the means the model uses to do the work, such as research or a calculation. Here: `lookupCategories`, which lists the bakery's bookkeeping categories.
- **Agent loop** — the model call in a loop, with our caps. It is `src/loop.ts`.
- **MCP server** — a standard way to give tools, resources and prompts to many AI apps at once (Claude, ChatGPT, our own worker). Step 21 builds one.
- **AI Worker** — a loop made dependable: a job, tools, limits, a reviewer and a known cost per result.
