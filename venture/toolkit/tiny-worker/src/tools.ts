import { z } from "zod";
import type { Tool } from "./types.ts";

// A made-up bakery's chart of accounts. All data is invented; no customer data is here.
const CHART_OF_ACCOUNTS = [
  { code: "5000", name: "Cost of goods sold - ingredients", usedFor: ["flour", "sugar", "butter", "bakery supplies", "metro"] },
  { code: "6100", name: "Rent", usedFor: ["rent", "lease", "shop"] },
  { code: "6200", name: "Utilities", usedFor: ["electric", "gas", "water", "internet"] },
  { code: "6300", name: "Bank fees", usedFor: ["bank charge", "card fee", "statement fee"] },
  { code: "6400", name: "Repairs and maintenance", usedFor: ["repair", "service", "parts"] },
  { code: "7000", name: "Sales income", usedFor: ["deposit", "card takings", "sales"] },
];

// The input schema is typed. It gives the TypeScript type, the runtime check
// and the JSON Schema the model reads.
const LookupInput = z.object({
  bankLine: z
    .string()
    .min(1)
    .describe(
      "One line from the bank feed, as the bank wrote it, for example 'METRO FLOUR SUPPLY 4,250.00 DR'.",
    ),
});

// The name and description must say what the tool does and when to use it,
// because the model chooses a tool from these words.
export const lookupCategories: Tool = {
  name: "lookupCategories",
  description:
    "List the bakery's bookkeeping categories (chart of accounts) with the words each one is used for. Call this before you suggest a category for a bank line, so the suggestion uses a real category code.",
  inputSchema: z.toJSONSchema(LookupInput),
  run: async (input) => {
    const { bankLine } = LookupInput.parse(input);
    return { bankLine, categories: CHART_OF_ACCOUNTS };
  },
};
