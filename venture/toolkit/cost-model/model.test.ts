import { describe, expect, it } from "vitest";
import { costModel, PRICES, TYPICAL_JOB } from "./model.ts";
import type { Prices, Job } from "./model.ts";

const prices: Prices = { model: "test-model", inputPer1k: 1, outputPer1k: 2, readOn: "2026-12-22" };

function job(overrides: Partial<Job> = {}): Job {
  return {
    transactions: 10,
    categorizeTokensIn: 50,
    categorizeTokensOut: 20,
    matchItems: 10,
    exceptions: 2,
    exceptionTokensIn: 100,
    exceptionTokensOut: 50,
    reports: 1,
    reportTokensIn: 500,
    reportTokensOut: 200,
    runtimeMinutes: 5,
    runtimeCostPerMinute: 0.001,
    reviewMinutes: 30,
    reviewerHourlyCost: 20,
    pricePerJob: 50,
    ...overrides,
  };
}

describe("costModel", () => {
  it("gives a known total cost for known inputs", () => {
    const result = costModel(prices, job());
    // categorize: (10*50)/1000*1 + (10*20)/1000*2 = 0.5 + 0.4 = 0.9
    // exception: (2*100)/1000*1 + (2*50)/1000*2 = 0.2 + 0.2 = 0.4
    // report: (1*500)/1000*1 + (1*200)/1000*2 = 0.5 + 0.4 = 0.9
    // runtime: 5 * 0.001 = 0.005
    // review: 30/60 * 20 = 10
    // total: 0.9 + 0 + 0.4 + 0.9 + 0.005 + 10 = 12.205
    expect(result.costPerJob).toBeCloseTo(12.205, 5);
    expect(result.costByKind.categorize).toBeCloseTo(0.9, 5);
    expect(result.costByKind.match).toBe(0);
    expect(result.costByKind.exception).toBeCloseTo(0.4, 5);
    expect(result.costByKind.report).toBeCloseTo(0.9, 5);
    expect(result.costByKind.runtime).toBeCloseTo(0.005, 5);
    expect(result.costByKind.review).toBeCloseTo(10, 5);
  });

  it("gives a negative contribution when price is below cost", () => {
    const result = costModel(prices, job({ pricePerJob: 5 }));
    expect(result.contribution).toBeLessThan(0);
  });

  it("changes only review cost and total when review minutes change", () => {
    const base = costModel(prices, job());
    const changed = costModel(prices, job({ reviewMinutes: 60 }));
    expect(changed.costByKind.review).not.toBe(base.costByKind.review);
    expect(changed.costByKind.categorize).toBe(base.costByKind.categorize);
    expect(changed.costByKind.exception).toBe(base.costByKind.exception);
    expect(changed.costByKind.report).toBe(base.costByKind.report);
    expect(changed.costByKind.runtime).toBe(base.costByKind.runtime);
    expect(changed.costByKind.match).toBe(base.costByKind.match);
  });

  it("changes only model-based costs when model price changes", () => {
    const base = costModel(prices, job());
    const newPrices = { ...prices, inputPer1k: 5, outputPer1k: 10 };
    const changed = costModel(newPrices, job());
    expect(changed.costByKind.categorize).not.toBe(base.costByKind.categorize);
    expect(changed.costByKind.exception).not.toBe(base.costByKind.exception);
    expect(changed.costByKind.report).not.toBe(base.costByKind.report);
    expect(changed.costByKind.match).toBe(base.costByKind.match);
    expect(changed.costByKind.runtime).toBe(base.costByKind.runtime);
    expect(changed.costByKind.review).toBe(base.costByKind.review);
  });

  it("gives zero categorizing cost when transactions are zero", () => {
    const result = costModel(prices, job({ transactions: 0 }));
    expect(result.costByKind.categorize).toBe(0);
  });

  it("contribution equals price minus total cost", () => {
    const result = costModel(prices, job());
    expect(result.contribution).toBeCloseTo(job().pricePerJob - result.costPerJob, 5);
  });

  it("gives the typical job cost and contribution shown in first-price.md", () => {
    const result = costModel(PRICES, TYPICAL_JOB);
    // categorize: 200 * (650/1000*0.00025 + 54/1000*0.0015) = 0.0487
    // exception: 10 * (500/1000*0.00025 + 150/1000*0.0015) = 0.0035
    // report: 1 * (1000/1000*0.00025 + 400/1000*0.0015) = 0.00085
    // runtime: 5 * 0 = 0 (free plan; was guessed $0.001/min)
    // review: 30/60 * 10 = 5
    // total: 5.05305; contribution: 9 - 5.05305 = 3.94695
    expect(result.costPerJob).toBeCloseTo(5.05305, 5);
    expect(result.costByKind.review).toBeCloseTo(5, 5);
    expect(result.contribution).toBeCloseTo(3.94695, 5);
  });
});
