# Step 02: How AI Workers Work — NOTES

Done when: `venture/toolkit/tiny-worker/` runs one tool in a loop with a five-turn cap and a five-cent cap, writes a trace of every call, and its four tests pass with no key.

Route: On my own
Hours: in class 0 · at home 4 · with real people 0 · total 4

## What I did

- Built the tiny worker for Ledger Desk: one tool (`lookupCategories`), an agent loop, a trace.
- Added a free model route, because I do not use paid keys.
- The loop stops three ways: the model answers, five turns are used, or the run costs more than five cents.
- Each call's input tokens, output tokens, cost and time go into a trace.
- Four tests run with no key and no network: three loop tests from recorded answers (tool called once, turn cap, dollar cap) and one providers test with a fake network.
- The tool input is typed with Zod.

## Free route (no paid key)

Groq signup gave an error, so Google AI Studio is the only free route left in the code (GitHub Models was retired on 30 July 2026). `src/run.ts` uses the first key in `.env`: `GEMINI_API_KEY` (free) or `ANTHROPIC_API_KEY` (paid). `src/providers.ts` holds both routes; the loop, caps and trace are the same.

Limits: the five-cent cap cannot trigger on a free key, so `trace.json` proves tokens, not money. There is no Console spending limit to set; the key is in a git-ignored `.env`, and no real customer data goes to a free tier. My run used a free model, not Claude; the trace records `provider` and `model`.

## The real run

- Provider: Gemini free tier, `gemini-3.5-flash-lite`. Stopped for the model's answer.
- Two calls: turn 1 asked for `lookupCategories`; turn 2 answered with no tool.
- Tokens: 176 in / 30 out, then 385 in / 49 out. Cost: 0 cents.
- Answer: category 5000, Cost of goods sold - ingredients.
- Files: `trace.json` and `fixtures/live-run.json`.

## The six words, in my own words

- **Model:** reads and writes text by predicting the next token. I use Gemini (`gemini-3.5-flash-lite`, free tier).
- **Token:** a small piece of text. On the free tier the cost is $0, but tokens are still counted.
- **Tool:** my own code, run only when the model asks. Here it lists the bakery's bookkeeping categories.
- **Agent loop:** a model call in a loop; it asks for a tool, my code runs it, and it stops on an answer or a cap.
- **MCP server:** a standard way to give tools, resources and prompts to many AI apps at once (step 21).
- **AI Worker:** a loop made dependable, with a job, tools, memory, limits, a reviewer and a known cost.

## Dr. Gilsdorf rounds (tool description and loop comments)

- Round 1: 7/10 (clear 7, specific 6, honest 8). Tool description says what it does; loop comments explain the caps.
- Round 2: 8.5/10 (clear 9, specific 8, honest 8.5). Each function says why it exists; the three stops are named; costs are in one file.
- Round 3: 9/10 (clear 9, specific 9, honest 9). No claim that a real Claude run happened; the open item is written plainly.

Stopped at 9/10.

## Practice questions

Score: 9/11. Missed: Q3, Q4 — both Domain 4 (4.2 How AI Workers, Skills and MCP Work). Re-read the Key concepts section. Answered alone, without AI, before opening the answers.

## What I would do differently

- Get the API key and the spending limit before building.
- Ask for the plan before the code, as the step says.

## Reflection

- What I learned: an agent is a model call in a loop, and the caps are mine to write.
- What was hard and how I got past it: the words token, trace and cap were new; the small files and their comments made them clear.
- What I will learn next on my own: how to read a trace and judge whether a run was too expensive.
