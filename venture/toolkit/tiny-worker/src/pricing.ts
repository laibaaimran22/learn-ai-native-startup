// What one model call costs. Prices are US dollars per million tokens and they change;
// change them here only, so every cost in the trace comes from one place.
export type Price = { input: number; output: number };

export const CLAUDE_SONNET_PRICE: Price = { input: 3.0, output: 15.0 };

// A free tier: the call still costs time and daily allowance, but no money.
export const FREE_TIER_PRICE: Price = { input: 0, output: 0 };

// Cost of one call, in cents. We keep the fraction: one call can cost less than a cent.
export function costCents(
  usage: { inputTokens: number; outputTokens: number },
  price: Price = CLAUDE_SONNET_PRICE,
): number {
  const dollars = (usage.inputTokens * price.input + usage.outputTokens * price.output) / 1_000_000;
  return dollars * 100;
}
