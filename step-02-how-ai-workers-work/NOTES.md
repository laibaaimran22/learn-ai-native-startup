# Step 02: How AI Workers Work — NOTES

Done when: `venture/toolkit/tiny-worker/` runs one tool in a loop with a five-turn cap and a five-cent cap, writes a trace of every call, and its four tests pass with no key.

## What I did

- Built the tiny worker for Ledger Desk: one tool (`lookupCategories`), an agent loop, a trace.
- Added a free model route, because I do not use paid keys.
- The loop stops three ways: the model answers, five turns are used, or the run costs more than five cents.
- Each call's input tokens, output tokens, cost and time go into a trace.
- Four tests run with no key and no network: three loop tests from recorded answers (tool called once, turn cap, dollar cap) and one providers test with a fake network (the free OpenAI-shaped route sends the tool and reads back a tool call).
- The tool input is typed with Zod, and the tool name and description say what it does and when to use it.

## Free route (no paid key)

Groq signup gave an error, so Google AI Studio is the only free route left in the code. GitHub Models is not an option: GitHub retired it on 30 July 2026.

I do not use paid services. The worker can reach a free model instead of Claude:

- `GEMINI_API_KEY` (aistudio.google.com, free, no card)
- `ANTHROPIC_API_KEY` (paid, only if I ever have it)

`src/run.ts` uses the first key it finds in `.env`. `src/providers.ts` holds the two routes: Anthropic's API, and any free API with the OpenAI shape. The loop, the caps and the trace are the same for both.

Honest limits of the free route, written down as the zero-cost workflow asks:

- The five-cent cap can't trigger on a free key, because the price is zero. The five-turn cap still stops a runaway loop. So `trace.json` proves the token count, not the money.
- The academy checklist asks for a Console workspace with a spending limit. With a free key there is no spending limit to set. Instead the key sits in a git-ignored `.env`, and no real data or customer data ever goes to a free tier.
- The Anthropic step asks for a run against Claude. My run uses a smaller, free model. The answer may be weaker, and I mark that in the trace as `provider` and `model`.

## The real run

- Provider: Gemini free tier, model `gemini-3.5-flash-lite`. Key in a git-ignored `.env`, never in the repo.
- Result: it stopped for the model's answer (`stoppedBy: answer`).
- Two calls: turn 1 asked for `lookupCategories` with the bank line; turn 2 gave the answer with no tool.
- Tokens: 176 in / 30 out, then 385 in / 49 out. Cost: 0 cents, because the tier is free.
- Answer: category 5000, Cost of goods sold - ingredients, with a reason.
- Files: `trace.json` and `fixtures/live-run.json` (the same answers, replayed by the tests with no key).

## Practice questions

Score: 9/11. Missed: Q3, Q4 — both Domain 4 (Building Universal AI Applications, 4.2 How AI Workers, Skills and MCP Work). Re-read: Key concepts section. Answered alone, without AI, before opening the answers.

## The six words, in my own words

- **Model:** reads text and writes text. It predicts the next token from the text it has, and shows us the result. For now I use Gemini (`gemini-3.5-flash-lite`, free tier).
- **Token:** a small piece of text (a chunk of a word, a number or punctuation). The model reads and writes in tokens. On the free tier the money cost is $0, but tokens are still counted.
- **Tool:** my own code, run only when the model asks. It is the means the model uses to do the work, such as research or a calculation. Here it lists the bakery's bookkeeping categories.
- **Agent loop:** a model call inside a loop. The model asks for a tool, my code runs it, the result goes back, and it stops when the model answers or a cap is hit.
- **MCP server:** a standard way to give tools, resources and prompts to many AI apps at once (Claude, ChatGPT, my own worker). I build one in step 21.
- **AI Worker:** a loop made dependable. It has a job, tools, memory, limits, a reviewer and a known cost per result.

## Dr. Gilsdorf rounds (on the tool description and the loop comments)

- Round 1 grade: 7/10 (clear: 7, specific: 6, honest: 8). Evidence: tool description says what it does; loop comments explain the caps.
- Round 2 grade: 8.5/10 (clear: 9, specific: 8, honest: 8.5). Evidence: each function says why it exists; the three stops are named; costs are in one file.
- Round 3 grade: 9/10 (clear: 9, specific: 9, honest: 9). Evidence: no claim that a real model run happened; the open item is written plainly.

Stopped at 9/10.

## Acceptance of the free route

Per the [zero-cost workflow](../../docs/quratulain-zero-cost-ai-workflow.md), a free tier is fine while the data is made up, and a paid key with a spending limit comes before any real customer's data. The numbers I use (a made-up bakery's chart of accounts) are invented.

## What I would do differently

- Get the API key and the spending limit before building, so the real run happens in the same session.
- Ask for the plan before the code, as the step says.

## Reflection

- What I learned: an agent is only a model call in a loop, and the caps are mine to write.
- What was hard and how I got past it: the words token, trace and cap were new; the small files and their comments made them clear.
- What I will learn next on my own: how to read a trace and judge whether a run was too expensive.
