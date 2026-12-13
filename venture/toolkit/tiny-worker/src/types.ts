// The shapes that pass between the loop, the model and our tools.
// They follow the Messages API, so a real call and a recorded answer look the same.

// A piece of text the model wrote.
export type TextBlock = { type: "text"; text: string };

// The model asking our code to run a tool.
// `raw` keeps the provider's own copy of the call, because one free provider
// (Google) sends a signature with each call and wants it back next turn.
export type ToolUseBlock = { type: "tool_use"; id: string; name: string; input: unknown; raw?: unknown };

// What the model sends back in one response.
export type ContentBlock = TextBlock | ToolUseBlock;

// What our code sends back for a tool call.
export type ToolResultBlock = {
  type: "tool_result";
  tool_use_id: string;
  content: string;
  is_error?: boolean;
};

// One turn of the conversation. The API reads these in order.
export type ChatMessage = {
  role: "user" | "assistant";
  content: string | ContentBlock[] | ToolResultBlock[];
};

// One model response: why it stopped, what it wrote, and what it used.
export type ModelResponse = {
  stopReason: string;
  content: ContentBlock[];
  usage: { inputTokens: number; outputTokens: number };
};

// Makes one model call. Tests swap in a recorded answer here.
export type ModelCall = (messages: ChatMessage[], tools: Tool[]) => Promise<ModelResponse>;

// A tool is a name, a description, an input schema the model reads,
// and the function our own code runs.
export type Tool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run: (input: unknown) => Promise<unknown>;
};
