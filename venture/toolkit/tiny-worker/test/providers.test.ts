import { afterEach, describe, expect, it, vi } from "vitest";
import { openAiCompatibleModel } from "../src/providers.ts";
import { lookupCategories } from "../src/tools.ts";

// A fake network: it records the request and answers with a saved shape.
function fakeFetch(body: unknown) {
  const calls: { url: string; body: unknown }[] = [];
  const fetch = async (url: string, init: { body?: unknown }) => {
    calls.push({ url, body: JSON.parse(String(init.body)) });
    return { ok: true, json: async () => body } as unknown as Response;
  };
  vi.stubGlobal("fetch", fetch);
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the free OpenAI-shaped provider", () => {
  it("sends our tool in the OpenAI shape and reads back a tool call", async () => {
    const calls = fakeFetch({
      choices: [
        {
          message: {
            content: null,
            tool_calls: [
              {
                id: "call_1",
                function: {
                  name: "lookupCategories",
                  arguments: '{"bankLine":"METRO FLOUR SUPPLY 4,250.00 DR"}',
                },
              },
            ],
          },
        },
      ],
      usage: { prompt_tokens: 1000, completion_tokens: 50 },
    });

    const callModel = openAiCompatibleModel({
      baseUrl: "https://example.test/chat/completions",
      key: "test-key",
      model: "test-model",
      system: "You help a bakery.",
    });

    const response = await callModel([{ role: "user", content: "Which category?" }], [lookupCategories]);

    // The request carried our tool as a function with a typed schema.
    const sent = calls[0]!.body as {
      model: string;
      messages: { role: string }[];
      tools: { function: { name: string; parameters: unknown } }[];
    };
    expect(sent.model).toBe("test-model");
    expect(sent.messages[0]!.role).toBe("system");
    expect(sent.tools[0]!.function.name).toBe("lookupCategories");
    expect(sent.tools[0]!.function.parameters).toHaveProperty("properties");

    // The answer came back in our shapes, so the loop can run the tool.
    expect(response.stopReason).toBe("tool_use");
    expect(response.content).toHaveLength(1);
    expect(response.content[0]).toMatchObject({
      type: "tool_use",
      id: "call_1",
      name: "lookupCategories",
      input: { bankLine: "METRO FLOUR SUPPLY 4,250.00 DR" },
    });
    expect(response.usage).toEqual({ inputTokens: 1000, outputTokens: 50 });
  });
});
