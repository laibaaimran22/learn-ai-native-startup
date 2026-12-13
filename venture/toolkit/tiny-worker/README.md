# Ledger Desk tiny worker

One agent loop for Ledger Desk: one tool, a turn cap, a dollar cap, and a trace of every call.
All data is made up. No key is needed for the tests.

## Files, one line each

- `package.json` — the project, its scripts and its three packages.
- `tsconfig.json` — TypeScript in strict mode, no build step; Node 24 runs the `.ts` files.
- `.env.example` — the key names and placeholders. Copy it to `.env`; `.env` is git-ignored.
- `src/types.ts` — the shapes between the loop, the model and the tools.
- `src/pricing.ts` — the per-million token prices and the cost of one call, in cents.
- `src/tools.ts` — `lookupCategories`, the one Ledger Desk tool, with a typed input schema.
- `src/loop.ts` — the agent loop: the model call, the tool run, the two caps and the trace.
- `src/providers.ts` — the two model routes: Anthropic's API, and a free OpenAI-shaped API (Groq, Google AI Studio).
- `src/run.ts` — the real run: uses the first key it finds, then writes `trace.json`.
- `src/demo.ts` — a dry run: replays the recorded answer and prints the trace. No key, no cost.
- `src/testing/recorded.ts` — reads a fixture and replays it as the model. No key, no network.
- `fixtures/live-run.json` — the answers from one real Gemini run; the first test replays them.
- `fixtures/answer-then-stop.json` — a hand-written run in the same shape, used by the demo and the dollar-cap test.
- `fixtures/keeps-asking.json` — a made-up model that never answers, for the turn-cap test.
- `test/loop.test.ts` — three tests: tool called once, turn cap, dollar cap.
- `trace.json` — the trace of one real run. It appears after `npm run run`.

## Commands

```bash
npm install     # or: bun install
npm test        # the three tests, with no key and no network
npm run typecheck
npm run demo    # a dry run from the recorded answer; writes trace.fixture.json
npm run run     # one real run; needs a key in .env
```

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

- **Model** — reads text and writes text. Claude is the model here.
- **Token** — a piece of a word. You pay for input and output tokens.
- **Tool** — a function our own code runs when the model asks. Here: `lookupCategories`.
- **Agent loop** — the model call in a loop, with our caps. It is `src/loop.ts`.
- **MCP server** — a standard way to offer tools to many AI apps. Step 21 builds one.
- **AI Worker** — a loop made dependable: a job, tools, limits, a reviewer and a known cost per result.
