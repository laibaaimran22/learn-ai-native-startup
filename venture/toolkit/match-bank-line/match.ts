// Matches each bank line to the recorded transaction it pays for.
// The rules are in SPEC.md. Nothing here guesses.

export type Currency = string;

export type BankLine = {
  id: number;
  date: string; // ISO YYYY-MM-DD
  amount: number;
  currency: Currency;
  reference?: string;
};

export type Transaction = {
  id: string;
  date: string; // ISO YYYY-MM-DD
  amount: number;
  currency: Currency;
  reference?: string;
};

export type Match = {
  lineId: number;
  txId: string | null;
  reason: "matched" | "no match" | "ambiguous" | "currency mismatch";
};

// Days between two ISO dates. Whole days, rounded down.
function daysBetween(a: string, b: string): number {
  const ms = Math.abs(new Date(a).getTime() - new Date(b).getTime());
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

export function matchBankLines(
  lines: BankLine[],
  transactions: Transaction[],
  businessCurrency: Currency,
): Match[] {
  const used = new Set<string>();

  return lines.map((line) => {
    // Rule 4: a foreign-currency line never matches.
    if (line.currency !== businessCurrency) {
      return { lineId: line.id, txId: null, reason: "currency mismatch" };
    }

    const candidates = transactions.filter((tx) => {
      if (used.has(tx.id)) return false; // Rule 2: one transaction, once.
      if (tx.currency !== businessCurrency) return false;
      if (tx.amount !== line.amount) return false; // Rule 1: exact amount.
      if (daysBetween(tx.date, line.date) > 3) return false; // Rule 1: within 3 days.
      if (line.reference && tx.reference && line.reference !== tx.reference) return false;
      return true;
    });

    if (candidates.length === 0) {
      return { lineId: line.id, txId: null, reason: "no match" };
    }
    if (candidates.length > 1) {
      return { lineId: line.id, txId: null, reason: "ambiguous" }; // Rule 3: don't guess.
    }

    used.add(candidates[0]!.id);
    return { lineId: line.id, txId: candidates[0]!.id, reason: "matched" };
  });
}
