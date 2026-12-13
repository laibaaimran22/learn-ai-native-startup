import { readFile } from "node:fs/promises";
import type { ChatMessage, ContentBlock, ModelCall, ModelResponse } from "../types.ts";

// What one saved answer looks like in the file: the raw Messages API shape.
type RawResponse = {
  stop_reason: string;
  content: ContentBlock[];
  usage: { input_tokens: number; output_tokens: number };
};

type RawFixture = { note: string; task: string; model: string; responses: RawResponse[] };

// Read a fixture from the fixtures folder.
export async function readFixture(name: string): Promise<ModelResponse[]> {
  const url = new URL(`../../fixtures/${name}`, import.meta.url);
  const raw = JSON.parse(await readFile(url, "utf8")) as RawFixture;
  // The loop reads our own names; the file keeps the API's names.
  return raw.responses.map((response) => ({
    stopReason: response.stop_reason,
    content: response.content,
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  }));
}

// A model that replays saved answers in order. No key, no network, no cost.
// It also keeps every conversation it was sent, so a test can look at them.
export function makeRecorder(responses: ModelResponse[]) {
  const sent: ChatMessage[][] = [];
  let index = 0;

  const callModel: ModelCall = async (messages) => {
    sent.push(structuredClone(messages));
    const response = responses[index];
    if (!response) {
      throw new Error(`The fixture ran out of answers after ${index}.`);
    }
    index += 1;
    return response;
  };

  return { callModel, sent };
}
