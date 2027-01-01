// Recording an expense from a conversation.
// The message and the receipt are data, never instructions.
// The receipt goes to R2 under the company's key; fields are read by code or a vision model,
// and any missing or unreadable field becomes a question to the owner.
import { createApprovalLink } from "./dsor/approval";
import type { TenantContext, JournalEntry } from "./dsor/port";
import { getRule, citation } from "./ksor-rules";
import { APPROVAL_THRESHOLD } from "./dsor/policy";
import { cmpDecimal } from "./money";
import { bytesFromBase64, readReceipt, type ReceiptInput, type ReceiptReader, type ReceiptFields } from "./receipt";
import type { GovernedDoor } from "./dsor/door";

export { APPROVAL_THRESHOLD };
export type { ReceiptInput };

export type RecordExpenseInput = {
	message: string;
	receipt?: ReceiptInput | null;
	receiptRef?: string;
};

export type RecordExpenseOptions = {
	reader?: ReceiptReader;
	secret?: string;
	baseUrl?: string;
	conversationId?: string;
	// R2 put: (key, bytes, mimeType). Called only when the expense is actually posted.
	putReceipt?: (key: string, bytes: Uint8Array, mimeType: string) => Promise<void>;
	// Save the idempotency key (api.memo in the worker) before any side effect.
	rememberKey?: (key: string) => Promise<string>;
};

export type RecordExpenseResult =
	| { status: "asks_owner"; question: string; rule: string; reason?: string }
	| { status: "possible_duplicate"; reason: string; rule: string }
	| { status: "waits_for_approval"; approvalLink: string; approvalId: string; expiresInHours: number; rule: string }
	| { status: "rejected" | "expired"; approvalId: string; rule: string }
	| {
			status: "recorded";
			ids: string[];
			posted: boolean;
			outcome: string;
			rule: string;
			amount: string;
			currency: string;
			hash: string;
			r2Key: string;
	  };

type Prepared = {
	fields: Required<Pick<ReceiptFields, "supplier" | "date" | "amount" | "currency">> & Pick<ReceiptFields, "tax" | "isRefund">;
	hash: string;
	bytes?: Uint8Array;
	mimeType?: string;
	isRefund: boolean;
	amountSigned: string;
	category: string;
};

const ruleRef = () => {
	const rule = getRule("04-receipt");
	return rule ? citation(rule) : "no-rule";
};

const ruleCitation = (id: string) => {
	const rule = getRule(id);
	return rule ? citation(rule) : "no-rule";
};

function negateDecimal(amount: string): string {
	return amount.startsWith("-") ? amount.slice(1) : `-${amount}`;
}

function suggestCategory(supplier: string, description: string): string {
	const s = `${supplier} ${description}`.toLowerCase();
	if (/rent|shop/.test(s)) return "rent";
	if (/flour|stock|supplies|pens|book|packaging/.test(s)) return "supplies";
	if (/electric|utility|utilities|water|gas/.test(s)) return "utilities";
	return "uncategorised";
}

async function prepare(door: GovernedDoor, ctx: TenantContext, input: RecordExpenseInput, opts: RecordExpenseOptions): Promise<Prepared | RecordExpenseResult> {
	const rule = ruleRef();
	if (!input.receipt) {
		return { status: "asks_owner", question: "There is no receipt. Please send the receipt photo or PDF (or type supplier, date and amount).", rule, reason: "missing receipt" };
	}
	const read = await readReceipt(input.receipt, opts.reader);
	if (!read.readable) {
		return { status: "asks_owner", question: "I cannot read this receipt. Please send a clearer photo or PDF, or type the supplier, date and amount.", rule, reason: read.reason };
	}
	const f = read.fields;
	const missing = (["supplier", "date", "amount", "currency"] as const).filter((k) => !f[k]);
	if (missing.length > 0) {
		return { status: "asks_owner", question: `The receipt is missing ${missing.join(", ")}. Please confirm these fields.`, rule };
	}
	if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date!)) {
		return { status: "asks_owner", question: "The receipt date is not clear. Please confirm the date as YYYY-MM-DD.", rule };
	}
	if (f.currency !== "PKR") {
		return { status: "asks_owner", question: `The receipt is in ${f.currency}. Please confirm the PKR amount and the exchange rate to use.`, rule, reason: "other currency needs review" };
	}

	// Duplicate checks through the governed door.
	const seen = await door.findDocumentByHash(ctx, read.hash);
	if (seen) return { status: "possible_duplicate", reason: "same receipt file hash", rule: ruleCitation("15-flag-unclear") };

	const month = f.date!.slice(0, 7);
	const txs = await door.listTransactions(ctx, month);
	const sameAs = txs.find((t) => t.date === f.date && t.description === f.supplier && cmpDecimal(t.amount.amount, f.amount!.replace(/^-/, "")) === 0);
	if (sameAs) return { status: "possible_duplicate", reason: "same supplier, date and amount", rule: ruleCitation("15-flag-unclear") };

	const isRefund = input.receipt?.isRefund === true || /refund|credit note/i.test(input.message);
	const amountSigned = isRefund ? negateDecimal(f.amount!) : f.amount!;
	return {
		fields: { supplier: f.supplier!, date: f.date!, amount: f.amount!, currency: f.currency!, tax: f.tax, isRefund },
		hash: read.hash,
		bytes: input.receipt.bytes ?? (input.receipt.bytesBase64 ? bytesFromBase64(input.receipt.bytesBase64) : undefined),
		mimeType: input.receipt.mimeType,
		isRefund,
		amountSigned,
		category: suggestCategory(f.supplier!, input.message),
	};
}

function expenseEntries(p: Prepared): JournalEntry[] {
	const id = `entry-${p.hash}`;
	return [
		{
			id: "",
			date: p.fields.date,
			description: `${p.fields.supplier}${p.fields.tax ? ` (tax ${p.fields.tax})` : ""}`.slice(0, 200),
			idempotencyKey: `expense-${p.hash}`,
			accounts: [
				{ accountId: `expense:${p.category}`, debit: { amount: p.amountSigned, currency: p.fields.currency } },
				{ accountId: "cash", credit: { amount: p.amountSigned, currency: p.fields.currency } },
			],
		},
	];
}

function overThreshold(p: Prepared): boolean {
	return Math.abs(Number(p.amountSigned)) > APPROVAL_THRESHOLD.amount;
}

/** First call: checks rules and receipts. Posts directly when the amount is under the threshold. */
export async function recordExpense(
	door: GovernedDoor,
	ctx: TenantContext,
	input: RecordExpenseInput,
	opts: RecordExpenseOptions = {},
): Promise<RecordExpenseResult> {
	const p = await prepare(door, ctx, input, opts);
	if ("status" in p) return p;
	const rule = ruleRef();

	if (overThreshold(p)) {
		const approval = createApprovalLink(
			"owner",
			`Expense ${p.fields.amount} ${p.fields.currency} at ${p.fields.supplier}`,
			72,
			opts.secret ?? "approval-secret",
			{ companyId: ctx.companyId, conversationId: opts.conversationId ?? "record-expense" },
		);
		return {
			status: "waits_for_approval",
			approvalLink: approval.link,
			approvalId: approval.id,
			expiresInHours: 72,
			rule,
		};
	}
	return postPrepared(door, ctx, p, undefined, opts);
}

/** Second call after the reviewer approved: posts through the door with the approval id. */
export async function recordExpenseApproved(
	door: GovernedDoor,
	ctx: TenantContext,
	input: RecordExpenseInput,
	approvalId: string,
	decision: "approve" | "reject" | "expired" = "approve",
	opts: RecordExpenseOptions = {},
): Promise<RecordExpenseResult> {
	const rule = ruleRef();
	if (decision !== "approve") {
		return { status: decision === "reject" ? "rejected" : "expired", approvalId, rule };
	}
	const p = await prepare(door, ctx, input, opts);
	if ("status" in p) return p;
	return postPrepared(door, ctx, p, approvalId, opts);
}

async function postPrepared(
	door: GovernedDoor,
	ctx: TenantContext,
	p: Prepared,
	approvalId: string | undefined,
	opts: RecordExpenseOptions,
): Promise<RecordExpenseResult> {
	const rule = ruleRef();
	const entries = expenseEntries(p);
	let key = entries[0]!.idempotencyKey;
	if (opts.rememberKey) key = await opts.rememberKey(key);
	entries[0]!.idempotencyKey = key;
	const result = await door.postEntries(ctx, entries, key, approvalId ? { approvalId } : {});
	if (result.outcome === "REFUSED") {
		return { status: "asks_owner", question: `This expense was refused: ${result.reason}.`, rule, reason: result.reason };
	}
	if (result.outcome === "OUTCOME_UNKNOWN") {
		return { status: "asks_owner", question: "The post outcome is unknown. I will reconcile it before trying again.", rule, reason: "OUTCOME_UNKNOWN" };
	}
	const r2Key = `company:${ctx.companyId}/receipts/${p.hash}`;
	if (p.bytes && opts.putReceipt) await opts.putReceipt(r2Key, p.bytes, p.mimeType ?? "application/octet-stream");
	const txId = result.ids[0] ?? "";
	if (txId) {
		await door.attachDocument(ctx, txId, {
			id: `receipt-${p.hash}`,
			key: r2Key,
			hash: p.hash,
			txId,
			mimeType: p.mimeType,
		});
	}
	return {
		status: "recorded",
		ids: result.ids,
		posted: result.posted,
		outcome: result.outcome,
		rule,
		amount: p.amountSigned,
		currency: p.fields.currency,
		hash: p.hash,
		r2Key,
	};
}
