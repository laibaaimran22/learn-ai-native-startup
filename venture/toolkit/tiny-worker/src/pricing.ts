// What one model call costs. Prices are US dollars per million tokens and they change;
// change them here only, so every cost in the trace and the eval report comes from one place.
export type Price = { input: number; output: number };

export const CLAUDE_SONNET_PRICE: Price = { input: 3.0, output: 15.0 };

// Gemini published prices, read on 22 December 2026 from
// https://aistudio.google.com/docs/pricing (paid tier list). Both models also have a
// free tier, where the money is $0; the eval still prices the tokens at these rates,
// so the cost per job is the price a paying customer would cover.
export const GEMINI_35_FLASH_LITE_PRICE: Price = { input: 0.3, output: 2.5 };
export const GEMINI_31_FLASH_LITE_PRICE: Price = { input: 0.25, output: 1.5 };

export const PRICES_BY_MODEL: Record<string, Price> = {
  "gemini-3.5-flash-lite": GEMINI_35_FLASH_LITE_PRICE,
  "gemini-3.1-flash-lite": GEMINI_31_FLASH_LITE_PRICE,
};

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
