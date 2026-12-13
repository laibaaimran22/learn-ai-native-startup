// A dry run for when you have no key: replay the recorded answer, print the trace,
// and write it to trace.fixture.json. No model call, no network, no cost.
import { writeFile } from "node:fs/promises";
import { runWorker } from "./loop.ts";
import { lookupCategories } from "./tools.ts";
import { makeRecorder, readFixture } from "./testing/recorded.ts";

const TASK = "Suggest a category for the bank line 'METRO FLOUR SUPPLY 4,250.00 DR' and say why";

const recorder = makeRecorder(await readFixture("answer-then-stop.json"));
const result = await runWorker({ task: TASK, tools: [lookupCategories], callModel: recorder.callModel });

const output = {
  note: "Dry run: replayed from a recorded answer, not a real model call.",
  task: TASK,
  stoppedBy: result.stoppedBy,
  totalCents: result.totalCents,
  answer: result.answer,
  trace: result.trace,
};

await writeFile(new URL("../trace.fixture.json", import.meta.url), JSON.stringify(output, null, 2) + "\n");

console.log(`Stopped by: ${result.stoppedBy}`);
console.log(`Cost: ${result.totalCents.toFixed(3)} cents`);
console.log(`\nAnswer:\n${result.answer}\n`);
console.table(
  result.trace.map((entry) => ({
    turn: entry.turn,
    inputTokens: entry.inputTokens,
    outputTokens: entry.outputTokens,
    cents: Number(entry.costCents.toFixed(3)),
    toolAsked: entry.toolRequested ?? "-",
  })),
);
