// Cost model for one job of Ledger Desk: one month of books kept and closed
// for one small shop. Labels: measured, quoted, guessed.
// Full labels and sources are in venture/docs/first-price.md.

export type Prices = {
  model: string; // model the worker runs on: gemini-3.1-flash-lite (step 6 decision)
  inputPer1k: number; // quoted: $0.25 per 1M input tokens, Gemini 3.1 Flash-Lite list price
  outputPer1k: number; // quoted: $1.50 per 1M output tokens, Gemini 3.1 Flash-Lite list price
  readOn: string; // date the prices were read
};

export type Job = {
  transactions: number; // guessed: 200 bank transactions per month for a small shop
  categorizeTokensIn: number; // measured: step 6 eval, about 650 input tokens per bank-line call
  categorizeTokensOut: number; // measured: step 6 eval, about 54 output tokens per bank-line call
  matchItems: number; // guessed: 200 bank lines per month (matched by plain code, no model)
  exceptions: number; // guessed: 10 exceptions per month
  exceptionTokensIn: number; // guessed: 500 tokens per exception
  exceptionTokensOut: number; // guessed: 150 tokens per exception
  reports: number; // guessed: 1 report per month
  reportTokensIn: number; // guessed: 1,000 tokens per report
  reportTokensOut: number; // guessed: 400 tokens per report
  runtimeMinutes: number; // guessed: 5 minutes per job
  runtimeCostPerMinute: number; // measured: $0.00 per minute on Cloudflare Workers Free plan + Durable Objects free tier (spent $0 in step 18 run); paid plan not priced
  reviewMinutes: number; // guessed: 30 minutes per job (not timed on a real job)
  reviewerHourlyCost: number; // guessed: $10 per hour
  pricePerJob: number; // first price per closed month: $9 (PKR 2,500), offered price, not yet accepted
};

// Prices read on 2026-12-22 from https://aistudio.google.com/docs/pricing
// (paid tier list). The free tier spent $0 in money; paid rates show what a
// paying customer would cover.
export const PRICES: Prices = {
  model: "gemini-3.1-flash-lite",
  inputPer1k: 0.00025,
  outputPer1k: 0.0015,
  readOn: "2026-12-22",
};

// One typical job: one month of books for one clothing shop with one outlet.
export const TYPICAL_JOB: Job = {
  transactions: 200,
  categorizeTokensIn: 650,
  categorizeTokensOut: 54,
  matchItems: 200,
  exceptions: 10,
  exceptionTokensIn: 500,
  exceptionTokensOut: 150,
  reports: 1,
  reportTokensIn: 1000,
  reportTokensOut: 400,
  runtimeMinutes: 5,
  runtimeCostPerMinute: 0,
  reviewMinutes: 30,
  reviewerHourlyCost: 10,
  pricePerJob: 9,
};

export type CostByKind = {
  categorize: number;
  match: number;
  exception: number;
  report: number;
  runtime: number;
  review: number;
};

export type CostResult = {
  costPerJob: number;
  costByKind: CostByKind;
  contribution: number;
};

export function costModel(prices: Prices, job: Job): CostResult {
  // Categorizing: model-based
  const categorize =
    (job.transactions * job.categorizeTokensIn) / 1000 * prices.inputPer1k +
    (job.transactions * job.categorizeTokensOut) / 1000 * prices.outputPer1k;

  // Matching: plain code, no model cost
  const match = 0;

  // Exceptions: model-based
  const exception =
    (job.exceptions * job.exceptionTokensIn) / 1000 * prices.inputPer1k +
    (job.exceptions * job.exceptionTokensOut) / 1000 * prices.outputPer1k;

  // Reports: model-based
  const report =
    (job.reports * job.reportTokensIn) / 1000 * prices.inputPer1k +
    (job.reports * job.reportTokensOut) / 1000 * prices.outputPer1k;

  // Runtime
  const runtime = job.runtimeMinutes * job.runtimeCostPerMinute;

  // Review
  const review = (job.reviewMinutes / 60) * job.reviewerHourlyCost;

  const costPerJob = categorize + match + exception + report + runtime + review;

  const costByKind: CostByKind = {
    categorize,
    match,
    exception,
    report,
    runtime,
    review,
  };

  const contribution = job.pricePerJob - costPerJob;

  return { costPerJob, costByKind, contribution };
}
