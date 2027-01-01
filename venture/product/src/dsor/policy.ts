// Rules that govern the door, from the expert's admitted KSoR documents (ksor build output).
import { getRule, citation, type KsorRule } from "../ksor-rules";

export const APPROVAL_THRESHOLD = { amount: 5000, currency: "PKR" };

// Rules each command relies on. If a rule is not admitted by ksor build, the door refuses.
export const ACTION_RULES: Record<string, string[]> = {
	postEntries: ["04-receipt", "15-flag-unclear", "14-owner-signoff-before-close"],
	closePeriod: ["10-month-close-signoff", "14-owner-signoff-before-close"],
	attachDocument: ["13-keep-receipts"],
	listTransactions: ["15-flag-unclear"],
	listAccounts: ["15-flag-unclear"],
};

export function requiredRules(action: string): { ok: boolean; citations: string[]; missing: string[] } {
	const wanted = ACTION_RULES[action] ?? [];
	const citations: string[] = [];
	const missing: string[] = [];
	for (const id of wanted) {
		const rule: KsorRule | undefined = getRule(id);
		if (rule) citations.push(citation(rule));
		else missing.push(id);
	}
	return { ok: missing.length === 0, citations, missing };
}
