// Two ways to reach a model: Anthropic's own API, and any API that speaks the
// OpenAI "chat completions" shape. Groq, Google AI Studio and OpenRouter all
// speak that shape and all have a free tier. The loop does not care which one.
import type { ChatMessage, ContentBlock, ModelCall, ModelResponse, Tool, ToolResultBlock, ToolUseBlock } from "./types.ts";

// Anthropic's API already uses our shapes, so this is a small wrapper.
export function anthropicModel(key: string, model: string, system: string, maxTokens = 1024): ModelCall {
  return async (messages, tools) => {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        system,
        messages,
        tools: tools.map(toAnthropicTool),
      }),
    });

    if (!response.ok) {
      throw new Error(`The model call failed: ${response.status} ${await response.text()}`);
    }

    const data = (await response.json()) as {
      stop_reason: string;
      content: ContentBlock[];
      usage: { input_tokens: number; output_tokens: number };
    };

    return {
      stopReason: data.stop_reason,
      content: data.content,
      usage: { inputTokens: data.usage.input_tokens, outputTokens: data.usage.output_tokens },
    };
  };
}

function toAnthropicTool(tool: Tool) {
  return { name: tool.name, description: tool.description, input_schema: tool.inputSchema };
}

// Any free API with the OpenAI shape: Groq, Google AI Studio, OpenRouter.
export function openAiCompatibleModel(opts: {
  baseUrl: string;
  key: string;
  model: string;
  system: string;
}): ModelCall {
  return async (messages, tools) => {
    const response = await fetch(opts.baseUrl, {
      method: "POST",
      headers: { authorization: `Bearer ${opts.key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: opts.model,
        messages: [{ role: "system", content: opts.system }, ...toOpenAiMessages(messages)],
        tools: tools.map(toOpenAiTool),
      }),
    });

    if (!response.ok) {
      throw new Error(`The model call failed: ${response.status} ${await response.text()}`);
    }

    const data = (await response.json()) as {
      choices?: {
        message?: {
          content?: string | null;
          tool_calls?: { id: string; function: { name: string; arguments: string } }[];
        };
      }[];
      usage?: { prompt_tokens: number; completion_tokens: number };
    };

    const message = data.choices?.[0]?.message;
    if (!message) {
      throw new Error("The model returned no message. Check the model name and the key.");
    }
    return fromOpenAiMessage(message, data.usage);
  };
}

function toOpenAiTool(tool: Tool) {
  return {
    type: "function",
    function: { name: tool.name, description: tool.description, parameters: tool.inputSchema },
  };
}

// Our conversation, written the way an OpenAI-shaped API expects it.
function toOpenAiMessages(messages: ChatMessage[]): Record<string, unknown>[] {
  const output: Record<string, unknown>[] = [];

  for (const message of messages) {
    if (typeof message.content === "string") {
      output.push({ role: message.role, content: message.content });
      continue;
    }

    // A union of two block lists; each branch keeps only its own kind.
    const blocks = message.content as (ContentBlock | ToolResultBlock)[];

    if (message.role === "assistant") {
      const text = blocks
        .filter((b): b is { type: "text"; text: string } => b.type === "text")
        .map((b) => b.text)
        .join("\n");
      const calls = blocks.filter((b): b is ToolUseBlock => b.type === "tool_use").map(toOpenAiCall);
      output.push(
        calls.length > 0
          ? { role: "assistant", content: text, tool_calls: calls }
          : { role: "assistant", content: text },
      );
      continue;
    }

    // A user message here holds tool results, one message per result.
    for (const block of blocks) {
      if (block.type !== "tool_result") continue;
      output.push({ role: "tool", tool_call_id: block.tool_use_id, content: block.content });
    }
  }

  return output;
}

// Send the call back exactly as the provider gave it when we can,
// so a signature or another extra field is not lost.
function toOpenAiCall(block: ToolUseBlock) {
  if (block.raw) return block.raw;
  return {
    id: block.id,
    type: "function",
    function: { name: block.name, arguments: JSON.stringify(block.input) },
  };
}

// The API's answer, written in our shapes.
function fromOpenAiMessage(
  message: {
    content?: string | null;
    tool_calls?: { id: string; function: { name: string; arguments: string } }[];
  },
  usage: { prompt_tokens: number; completion_tokens: number } | undefined,
): ModelResponse {
  const content: ContentBlock[] = [];
  if (message.content) content.push({ type: "text", text: message.content });

  for (const call of message.tool_calls ?? []) {
    let input: unknown = {};
    try {
      input = JSON.parse(call.function.arguments || "{}");
    } catch {
      input = {};
    }
    content.push({ type: "tool_use", id: call.id, name: call.function.name, input, raw: call });
  }

  return {
    stopReason: (message.tool_calls?.length ?? 0) > 0 ? "tool_use" : "end_turn",
    content,
    usage: {
      inputTokens: usage?.prompt_tokens ?? 0,
      outputTokens: usage?.completion_tokens ?? 0,
    },
  };
}
