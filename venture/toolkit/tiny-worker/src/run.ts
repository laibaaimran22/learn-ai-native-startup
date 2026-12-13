import { writeFile } from "node:fs/promises";
import { runWorker } from "./loop.ts";
import { CLAUDE_SONNET_PRICE, FREE_TIER_PRICE } from "./pricing.ts";
import type { Price } from "./pricing.ts";
import { anthropicModel, openAiCompatibleModel } from "./providers.ts";
import { lookupCategories } from "./tools.ts";
import type { ModelCall, ModelResponse } from "./types.ts";

// The one task we run for real. It uses made-up data.
const TASK = "Suggest a category for the bank line 'METRO FLOUR SUPPLY 4,250.00 DR' and say why";
const SYSTEM =
  "You are a bookkeeping assistant for one small bakery. Use the tools to check facts. Give the category code and a short reason.";

// A provider is one way to reach a model: a name, a model, a price and the call itself.
type Provider = { name: string; model: string; price: Price; callModel: ModelCall };

// We use the first key we find, so a free key works when there is no paid one.
function pickProvider(): Provider | null {
  const key = process.env.ANTHROPIC_API_KEY;
  if (key) {
    return {
      name: "anthropic",
      model: "claude-sonnet-4-5",
      price: CLAUDE_SONNET_PRICE,
      callModel: anthropicModel(key, "claude-sonnet-4-5", SYSTEM),
    };
  }

  const groq = process.env.GROQ_API_KEY;
  if (groq) {
    const model = process.env.MODEL ?? "llama-3.3-70b-versatile";
    return {
      name: "groq",
      model,
      price: FREE_TIER_PRICE,
      callModel: openAiCompatibleModel({
        baseUrl: "https://api.groq.com/openai/v1/chat/completions",
        key: groq,
        model,
        system: SYSTEM,
      }),
    };
  }

  const openRouter = process.env.OPENROUTER_API_KEY;
  if (openRouter) {
    const model = process.env.MODEL ?? "meta-llama/llama-3.3-70b-instruct:free";
    return {
      name: "openrouter (free model)",
      model,
      price: FREE_TIER_PRICE,
      callModel: openAiCompatibleModel({
        baseUrl: "https://openrouter.ai/api/v1/chat/completions",
        key: openRouter,
        model,
        system: SYSTEM,
      }),
    };
  }

  const gemini = process.env.GEMINI_API_KEY;
  if (gemini) {
    const model = process.env.MODEL ?? "gemini-3.5-flash-lite";
    return {
      name: "gemini (free tier)",
      model,
      price: FREE_TIER_PRICE,
      callModel: openAiCompatibleModel({
        baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        key: gemini,
        model,
        system: SYSTEM,
      }),
    };
  }

  return null;
}

const provider = pickProvider();
if (!provider) {
  console.error(
    "No key found. Put a free key in .env: GEMINI_API_KEY, GROQ_API_KEY or OPENROUTER_API_KEY. Use ANTHROPIC_API_KEY only if you have one.",
  );
  process.exit(1);
}

// Every answer, kept so we can save it as a fixture that the tests can replay.
const saved: ModelResponse[] = [];

const result = await runWorker({
  task: TASK,
  tools: [lookupCategories],
  callModel: async (messages, tools) => {
    const response = await provider.callModel(messages, tools);
    saved.push(response);
    return response;
  },
  price: provider.price,
});

// The trace: what each call cost and what it asked for. No key goes in here.
const trace = {
  task: TASK,
  provider: provider.name,
  model: provider.model,
  stoppedBy: result.stoppedBy,
  totalCents: result.totalCents,
  answer: result.answer,
  trace: result.trace,
};
await writeFile(new URL("../trace.json", import.meta.url), JSON.stringify(trace, null, 2) + "\n");

// Save the answers as a fixture, so the same run can be replayed with no key.
await writeFile(
  new URL("../fixtures/live-run.json", import.meta.url),
  JSON.stringify(
    {
      note: "Recorded from one real run. The tests can replay it with no key.",
      task: TASK,
      model: provider.model,
      responses: saved.map((response) => ({
        stop_reason: response.stopReason,
        content: response.content,
        usage: {
          input_tokens: response.usage.inputTokens,
          output_tokens: response.usage.outputTokens,
        },
      })),
    },
    null,
    2,
  ) + "\n",
);

console.log(`\nProvider: ${provider.name} (${provider.model})`);
console.log(`Stopped by: ${result.stoppedBy}`);
console.log(
  `Cost: ${result.totalCents.toFixed(3)} cents${
    provider.price.input === 0 ? " on a free tier (tokens are counted, money is not)" : ""
  }`,
);
console.log(`\nAnswer:\n${result.answer ?? "(no answer)"}\n`);
console.table(
  result.trace.map((entry) => ({
    turn: entry.turn,
    inputTokens: entry.inputTokens,
    outputTokens: entry.outputTokens,
    cents: Number(entry.costCents.toFixed(3)),
    toolAsked: entry.toolRequested ?? "-",
  })),
);
console.log("Wrote trace.json and fixtures/live-run.json.");
