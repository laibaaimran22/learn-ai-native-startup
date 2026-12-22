// Shared by the two Promptfoo test files. Reads golden/cases.jsonl and turns each case
// into a Promptfoo test: the code check first, a judge for the reason second.
import { readFileSync } from "node:fs";

export type GoldenCase = {
  id: string;
  kind: "common" | "awkward" | "costly";
  input: string;
  expected: string;
  expected_name: string;
  held_out: boolean;
};

export function loadCases(): GoldenCase[] {
  const path = new URL("../golden/cases.jsonl", import.meta.url);
  const text = readFileSync(path, "utf8").trim();
  return text.split("\n").map((line) => JSON.parse(line) as GoldenCase);
}

// The code check: README step 6 asks for code where the answer is exact.
const codeCheck = `
const text = typeof output === "string" ? output : JSON.stringify(output);
const match = text.match(/CODE:\\s*([A-Za-z0-9_]+)/i);
const got = match ? match[1].toUpperCase() : null;
const want = String(context.vars.expected).toUpperCase();
return { pass: got === want, score: got === want ? 1 : 0, reason: "CODE: " + (got ?? "none") + " (right: " + want + ")" };
`;

// The judge rubric, for the reason only. The chart is copied here so the judge can
// check what the words mean; it matches src/tools.ts.
export const REASON_RUBRIC = [
  "The output has two lines, CODE and REASON, about one bakery bank line.",
  "The bakery chart of accounts is:",
  "5000 ingredients (flour, sugar, butter, bakery supplies, metro);",
  "6100 rent (rent, lease, shop);",
  "6200 utilities (electric, gas, water, internet);",
  "6300 bank fees (bank charge, card fee, statement fee);",
  "6400 repairs and maintenance (repair, service, parts);",
  "7000 sales income (deposit, card takings, sales);",
  "NEEDS_REVIEW when no category fits (for example a transfer between own accounts, or the owner's personal spending).",
  "Grade only the REASON line for the CODE, not the bank line itself.",
  "Sound means the reason is correct, specific and names the words in the bank line that fit the category.",
  "Weak means the reason is vague but not misleading. Wrong means it contradicts the code or the chart, or has nothing to do with the bank line.",
  "Pass only when the reason is sound. Do not require the worker's REASON line to contain a grade word.",
  "In your own grading answer, start the reason with the single grade word: sound, weak or wrong.",
].join(" ");

export function testsFor(heldOut: boolean) {
  return loadCases()
    .filter((c) => c.held_out === heldOut)
    .map((c) => ({
      description: `${c.id} (${c.kind}) ${c.input}`,
      vars: { bankLine: c.input, expected: c.expected, case_id: c.id },
      assert: [
        { type: "javascript", value: codeCheck },
        {
          type: "llm-rubric",
          value: `${REASON_RUBRIC} The bank line the worker was given is: '${c.input}'.`,
        },
      ],
    }));
}
