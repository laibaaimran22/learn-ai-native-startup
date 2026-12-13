import { describe, expect, it } from "vitest";
import { runWorker } from "../src/loop.ts";
import { lookupCategories } from "../src/tools.ts";
import { makeRecorder, readFixture } from "../src/testing/recorded.ts";
import type { Tool } from "../src/types.ts";

const TASK = "Suggest a category for the bank line 'METRO FLOUR SUPPLY 4,250.00 DR' and say why";

// The real tool, with a note of every input it was given.
function watchLookup(): { tool: Tool; inputs: unknown[] } {
  const inputs: unknown[] = [];
  return {
    inputs,
    tool: {
      ...lookupCategories,
      run: async (input) => {
        inputs.push(input);
        return lookupCategories.run(input);
      },
    },
  };
}

describe("the tiny worker", () => {
  it("calls the tool once with the right input, then stops for the model's answer", async () => {
    // The answers from the real Gemini run, replayed with no key.
    const recorder = makeRecorder(await readFixture("live-run.json"));
    const lookup = watchLookup();

    const result = await runWorker({ task: TASK, tools: [lookup.tool], callModel: recorder.callModel });

    // The loop ran the tool once, with the bank line the model asked about.
    expect(lookup.inputs).toEqual([{ bankLine: "METRO FLOUR SUPPLY 4,250.00 DR" }]);

    // It stopped because the model answered, and the answer names a real category.
    expect(result.stoppedBy).toBe("answer");
    expect(result.answer).toContain("5000");

    // Two model calls, and the first one asked for the tool.
    expect(result.trace).toHaveLength(2);
    expect(result.trace[0]!.toolRequested).toBe("lookupCategories");
    expect(result.trace[1]!.toolRequested).toBeNull();

    // The second call sends more input, because it carries the tool result.
    expect(result.trace[1]!.inputTokens).toBeGreaterThan(result.trace[0]!.inputTokens);

    // The whole run cost less than the five-cent cap.
    expect(result.totalCents).toBeLessThan(5);
    expect(result.totalCents).toBeGreaterThan(0);
  });

  it("stops at the turn cap when the model keeps asking for the tool", async () => {
    const recorder = makeRecorder(await readFixture("keeps-asking.json"));
    const lookup = watchLookup();

    const result = await runWorker({ task: TASK, tools: [lookup.tool], callModel: recorder.callModel });

    // Five turns were allowed and five were used; the sixth answer was never read.
    expect(result.trace).toHaveLength(5);
    expect(lookup.inputs).toHaveLength(5);

    // It stopped for our reason, not the model's, and there is no answer to show.
    expect(result.stoppedBy).toBe("turn_cap");
    expect(result.answer).toBeNull();
  });

  it("stops at the dollar cap when one call costs more than the cap", async () => {
    const recorder = makeRecorder(await readFixture("answer-then-stop.json"));
    const lookup = watchLookup();

    // One tenth of a cent: the first call already passes it.
    const result = await runWorker({
      task: TASK,
      tools: [lookup.tool],
      callModel: recorder.callModel,
      maxCents: 0.1,
    });

    expect(result.stoppedBy).toBe("cost_cap");
    expect(result.trace).toHaveLength(1);
    expect(result.totalCents).toBeGreaterThan(0.1);
  });
});
