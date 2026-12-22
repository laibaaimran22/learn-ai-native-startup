// Cost model for one job of Ledger Desk: one month of books kept and closed
// for one small shop. Labels: measured, quoted, guessed.
// Prices read on 2026-12-22.

export type Prices = {
  inputPer1k: number; // price per 1,000 input tokens (guessed: free tier, $0)
  outputPer1k: number; // price per 1,000 output tokens (guessed: free tier, $0)
  readOn: string; // date prices were read
};

export type Job = {
  transactions: number; // guessed: 200 transactions per month for a small shop
  categorizeTokensIn: number; // guessed: 50 tokens per transaction
  categorizeTokensOut: number; // guessed: 20 tokens per transaction
  matchItems: number; // guessed: 200 bank lines per month
  exceptions: number; // guessed: 10 exceptions per month
  exceptionTokensIn: number; // guessed: 100 tokens per exception
  exceptionTokensOut: number; // guessed: 50 tokens per exception
  reports: number; // guessed: 1 report per month
  reportTokensIn: number; // guessed: 500 tokens per report
  reportTokensOut: number; // guessed: 200 tokens per report
  runtimeMinutes: number; // guessed: 5 minutes per job
  runtimeCostPerMinute: number; // guessed: $0.001 per minute
  reviewMinutes: number; // guessed: 30 minutes per job (no interviews yet)
  reviewerHourlyCost: number; // guessed: $20 per hour
  pricePerJob: number; // guessed: $50 per month (no interviews yet)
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