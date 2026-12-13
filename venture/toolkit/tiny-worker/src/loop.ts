import { CLAUDE_SONNET_PRICE, costCents } from "./pricing.ts";
import type { Price } from "./pricing.ts";
import type {
  ChatMessage,
  ContentBlock,
  ModelCall,
  Tool,
  ToolResultBlock,
  ToolUseBlock,
} from "./types.ts";

// The stops we write ourselves. A confused run can't pass these.
const DEFAULT_MAX_TURNS = 5;
const DEFAULT_MAX_CENTS = 5;

// One line of the trace: what one model call cost and what it asked for.
export type TraceEntry = {
  turn: number;
  inputTokens: number;
  outputTokens: number;
  costCents: number;
  toolRequested: string | null;
  modelStopReason: string;
  milliseconds: number;
};

// The result of a whole run.
export type RunResult = {
  answer: string | null;
  stoppedBy: "answer" | "turn_cap" | "cost_cap";
  trace: TraceEntry[];
  totalCents: number;
};

// The agent loop: a model call inside a loop, with your tools and your caps.
export async function runWorker(opts: {
  task: string;
  tools: Tool[];
  callModel: ModelCall;
  maxTurns?: number;
  maxCents?: number;
  price?: Price;
}): Promise<RunResult> {
  const maxTurns = opts.maxTurns ?? DEFAULT_MAX_TURNS;
  const maxCents = opts.maxCents ?? DEFAULT_MAX_CENTS;

  // The conversation so far. It starts with the task and grows every turn,
  // which is why the input tokens grow too.
  const messages: ChatMessage[] = [{ role: "user", content: opts.task }];
  const trace: TraceEntry[] = [];
  let totalCents = 0;

  for (let turn = 1; turn <= maxTurns; turn++) {
    const started = Date.now();
    const response = await opts.callModel(messages, opts.tools);

    const cost = costCents(response.usage, opts.price ?? CLAUDE_SONNET_PRICE);
    totalCents += cost;
    const requested = response.content.find((b): b is ToolUseBlock => b.type === "tool_use");

    trace.push({
      turn,
      inputTokens: response.usage.inputTokens,
      outputTokens: response.usage.outputTokens,
      costCents: cost,
      toolRequested: requested?.name ?? null,
      modelStopReason: response.stopReason,
      milliseconds: Date.now() - started,
    });

    // Stop 1: the dollar cap, checked after every call.
    if (totalCents > maxCents) {
      return { answer: null, stoppedBy: "cost_cap", trace, totalCents };
    }

    // Stop 2: the model gave its answer. It wants no more tools.
    if (response.stopReason !== "tool_use") {
      return { answer: textOf(response.content), stoppedBy: "answer", trace, totalCents };
    }

    // The model asked for a tool, so run it and send the result back.
    messages.push({ role: "assistant", content: response.content });
    messages.push({ role: "user", content: await runTools(response.content, opts.tools) });
  }

  // Stop 3: the turn cap. We used every turn and the model never answered.
  return { answer: null, stoppedBy: "turn_cap", trace, totalCents };
}

// Join the text blocks of one response into the answer we show the user.
function textOf(content: ContentBlock[]): string {
  return content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
}

// Run every tool the model asked for. A missing or failing tool becomes an error
// result, so the model can see what went wrong and try another way.
async function runTools(content: ContentBlock[], tools: Tool[]): Promise<ToolResultBlock[]> {
  const results: ToolResultBlock[] = [];
  for (const block of content) {
    if (block.type !== "tool_use") continue;
    const tool = tools.find((t) => t.name === block.name);
    if (!tool) {
      results.push({
        type: "tool_result",
        tool_use_id: block.id,
        content: `There is no tool named "${block.name}".`,
        is_error: true,
      });
      continue;
    }
    try {
      const output = await tool.run(block.input);
      results.push({ type: "tool_result", tool_use_id: block.id, content: JSON.stringify(output) });
    } catch (error) {
      results.push({
        type: "tool_result",
        tool_use_id: block.id,
        content: `The tool "${block.name}" failed: ${String(error)}`,
        is_error: true,
      });
    }
  }
  return results;
}
