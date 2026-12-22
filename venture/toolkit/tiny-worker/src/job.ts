// The job the tiny worker does: suggest a category for one bank line, and say why.
// The system prompt asks for two lines, so a code check can read the category exactly.
export const JOB_SYSTEM_PROMPT =
  "You are a bookkeeping assistant for one small bakery. Use the tools to check facts before you answer. " +
  "Reply with exactly two lines:\n" +
  "CODE: <the four-digit category code from the chart, or NEEDS_REVIEW when no category fits>\n" +
  "REASON: <one short sentence that names the words in the bank line that fit the category>";

// The task text sent to the model for one bank line.
export function taskFor(bankLine: string): string {
  return `Suggest a category for the bank line '${bankLine}' and say why.`;
}

// What we read back from the worker's answer. Missing parts are null, never guessed.
export type ParsedAnswer = { code: string | null; reason: string | null };

export function parseAnswer(answer: string | null): ParsedAnswer {
  if (!answer) return { code: null, reason: null };
  const code = answer.match(/CODE:\s*([A-Za-z0-9_]+)/i)?.[1]?.toUpperCase() ?? null;
  const reason = answer.match(/REASON:\s*([\s\S]+)/i)?.[1]?.trim() ?? null;
  return { code, reason };
}
