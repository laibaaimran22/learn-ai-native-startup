import { describe, expect, it } from "vitest";
import { matchBankLines } from "./match.ts";
import type { BankLine, Transaction } from "./match.ts";

const C = "PKR";

function line(id: number, amount: number, date: string, extra: Partial<BankLine> = {}): BankLine {
  return { id, date, amount, currency: C, ...extra };
}

function tx(id: string, amount: number, date: string, extra: Partial<Transaction> = {}): Transaction {
  return { id, date, amount, currency: C, ...extra };
}

describe("matchBankLines", () => {
  it("matches one line to one transaction with the same amount and date", () => {
    const result = matchBankLines([line(1, 1000, "2026-12-01")], [tx("T1", 1000, "2026-12-01")], C);
    expect(result).toEqual([{ lineId: 1, txId: "T1", reason: "matched" }]);
  });

  it("returns no match when the amounts differ", () => {
    const result = matchBankLines([line(1, 1000, "2026-12-01")], [tx("T1", 900, "2026-12-01")], C);
    expect(result[0]!.txId).toBeNull();
    expect(result[0]!.reason).toBe("no match");
  });

  it("matches when the dates are 3 days apart", () => {
    const result = matchBankLines([line(1, 1000, "2026-12-04")], [tx("T1", 1000, "2026-12-01")], C);
    expect(result[0]!.txId).toBe("T1");
  });

  it("returns no match when the dates are 4 days apart", () => {
    const result = matchBankLines([line(1, 1000, "2026-12-05")], [tx("T1", 1000, "2026-12-01")], C);
    expect(result[0]!.txId).toBeNull();
    expect(result[0]!.reason).toBe("no match");
  });

  it("returns no match when both references are present and differ", () => {
    const result = matchBankLines(
      [line(1, 1000, "2026-12-01", { reference: "INV-1" })],
      [tx("T1", 1000, "2026-12-01", { reference: "INV-2" })],
      C,
    );
    expect(result[0]!.txId).toBeNull();
    expect(result[0]!.reason).toBe("no match");
  });

  it("matches when both references are present and equal", () => {
    const result = matchBankLines(
      [line(1, 1000, "2026-12-01", { reference: "INV-1" })],
      [tx("T1", 1000, "2026-12-01", { reference: "INV-1" })],
      C,
    );
    expect(result[0]!.txId).toBe("T1");
    expect(result[0]!.reason).toBe("matched");
  });

  it("is ambiguous when two transactions could match the same line", () => {
    const result = matchBankLines(
      [line(1, 1000, "2026-12-01")],
      [tx("T1", 1000, "2026-12-01"), tx("T2", 1000, "2026-12-01")],
      C,
    );
    expect(result[0]!.txId).toBeNull();
    expect(result[0]!.reason).toBe("ambiguous");
  });

  it("returns no match for a split payment (two 500 lines, one 1000 transaction)", () => {
    const result = matchBankLines(
      [line(1, 500, "2026-12-01"), line(2, 500, "2026-12-01")],
      [tx("T1", 1000, "2026-12-01")],
      C,
    );
    expect(result[0]!.txId).toBeNull();
    expect(result[1]!.txId).toBeNull();
  });

  it("matches a refund line to a refund transaction", () => {
    const result = matchBankLines([line(1, -200, "2026-12-01")], [tx("T1", -200, "2026-12-01")], C);
    expect(result[0]!.txId).toBe("T1");
  });

  it("returns currency mismatch for a foreign-currency line", () => {
    const result = matchBankLines(
      [line(1, 1000, "2026-12-01", { currency: "USD" })],
      [tx("T1", 1000, "2026-12-01")],
      C,
    );
    expect(result[0]!.txId).toBeNull();
    expect(result[0]!.reason).toBe("currency mismatch");
  });

  it("uses a transaction only once", () => {
    const result = matchBankLines(
      [line(1, 1000, "2026-12-01"), line(2, 1000, "2026-12-01")],
      [tx("T1", 1000, "2026-12-01")],
      C,
    );
    expect(result[0]!.txId).toBe("T1");
    expect(result[1]!.txId).toBeNull();
  });

  it("returns an empty list for an empty line list", () => {
    const result = matchBankLines([], [tx("T1", 1000, "2026-12-01")], C);
    expect(result).toEqual([]);
  });

  it("marks every line as no match when there are no transactions", () => {
    const result = matchBankLines([line(1, 1000, "2026-12-01")], [], C);
    expect(result[0]!.txId).toBeNull();
    expect(result[0]!.reason).toBe("no match");
  });
});
