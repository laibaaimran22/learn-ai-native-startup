// Promptfoo custom provider: runs the tiny worker on one bank line and returns its answer.
// One provider per model; the model name comes from the provider's config in the YAML.
import { JOB_SYSTEM_PROMPT, parseAnswer, taskFor } from "./src/job.ts";
import { runWorker } from "./src/loop.ts";
import { openAiCompatibleModel } from "./src/providers.ts";
import { lookupCategories } from "./src/tools.ts";
import type { ModelCall } from "./src/types.ts";

type ProviderOptions = { config?: { model?: string; baseUrl?: string } };
type ProviderContext = { vars?: Record<string, string> };

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// The free tier has a per-minute limit, and a busy model can answer 503. On either we
// wait and try again, up to four times.
function withRetry(callModel: ModelCall, attempts = 4): ModelCall {
  return async (messages, tools) => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await callModel(messages, tools);
      } catch (error) {
        const text = String(error);
        const busy = text.includes("429") || text.includes("503") || text.includes("fetch failed");
        if (attempt >= attempts || !busy) throw error;
        await sleep(15_000 * attempt);
      }
    }
  };
}

export default class TinyWorkerProvider {
  private readonly model: string;
  private readonly baseUrl: string;

  constructor(options: ProviderOptions = {}) {
    this.model = options.config?.model ?? DEFAULT_MODEL;
    this.baseUrl = options.config?.baseUrl ?? DEFAULT_BASE_URL;
  }

  id(): string {
    return `tiny-worker:${this.model}`;
  }

  async callApi(prompt: string, _context?: ProviderContext) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return { error: "GEMINI_API_KEY is not set. Put a free Gemini key in .env." };
    }

    const callModel = withRetry(
      openAiCompatibleModel({
        baseUrl: this.baseUrl,
        key,
        model: this.model,
        system: JOB_SYSTEM_PROMPT,
      }),
    );

    try {
      const result = await runWorker({
        task: taskFor(prompt.trim()),
        tools: [lookupCategories],
        callModel,
      });

      const inputTokens = result.trace.reduce((sum, entry) => sum + entry.inputTokens, 0);
      const outputTokens = result.trace.reduce((sum, entry) => sum + entry.outputTokens, 0);
      const answer = result.answer ?? `NO_ANSWER: stopped by ${result.stoppedBy}`;
      const parsed = parseAnswer(result.answer);

      return {
        output: answer,
        tokenUsage: {
          total: inputTokens + outputTokens,
          prompt: inputTokens,
          completion: outputTokens,
        },
        metadata: {
          model: this.model,
          stoppedBy: result.stoppedBy,
          calls: result.trace.length,
          code: parsed.code,
          reason: parsed.reason,
        },
      };
    } catch (error) {
      return { error: `Worker call failed: ${String(error)}` };
    }
  }
}
