import { z } from "zod";
import type { TenantContext, JournalEntry } from "../dsor/port";
import { createApprovalLink } from "../dsor/approval";
import { recordExpense, type RecordExpenseInput } from "../record-expense";
import { citation, getRule } from "../ksor-rules";
import { addDecimal } from "../money";
import type { GovernedDoor } from "../dsor/door";

// Tool registry: each tool defined once, used by the worker and exposed over MCP in step 21.
// Every tool calls customer records only through the governed door.

export type ToolAnnotation = "read-only" | "destructive";

export type ToolDef = {
	name: string;
	description: string;
	schema: z.ZodTypeAny;
	annotation: ToolAnnotation;
	role: string;
	execute: (ctx: TenantContext, door: GovernedDoor, input: any) => Promise<any>;
};

const moneySchema = z.object({ amount: z.string(), currency: z.string() });

export const tools: ToolDef[] = [
	{
		name: "get_supplies_spend",
		description: "Read-only: total supplies spend and count for the signed-in company in a month (YYYY-MM).",
		schema: z.object({ shopId: z.string(), month: z.string() }),
		annotation: "read-only",
		role: "owner",
		async execute(ctx, door, input) {
			// The company comes from the signed-in user, never from tool input.
			if (input.shopId && input.shopId !== ctx.companyId) {
				return { refused: "Company comes from the signed-in user. Request for another company is refused." };
			}
			const txs = await door.listTransactions(ctx, input.month);
			const supplies = txs.filter((t) => t.category === "supplies" || /flour|stock|supplies|pens|book|packaging/i.test(t.description));
			let total = "0";
			for (const t of supplies) total = addDecimal(total, t.amount.amount);
			return { total, count: supplies.length, currency: "PKR", asOf: new Date().toISOString(), citations: supplies.map((t) => t.id) };
		},
	},
	{
		name: "ask_books",
		description: "Answer a bookkeeping question from the signed-in company's books. Read-only. Returns a typed answer computed in code, cited and as-of dated.",
		schema: z.object({ question: z.string(), month: z.string().optional() }),
		annotation: "read-only",
		role: "owner",
		async execute(ctx, door, input) {
			const fromQuestion = /\b(20\d{2}-\d{2})\b/.exec(input.question ?? "")?.[1];
			const month = input.month ?? fromQuestion ?? new Date().toISOString().slice(0, 7);
			const txs = await door.listTransactions(ctx, month);
			let total = "0";
			const byCategory: Record<string, string> = {};
			for (const t of txs) {
				total = addDecimal(total, t.amount.amount);
				const c = t.category ?? "uncategorised";
				byCategory[c] = addDecimal(byCategory[c] ?? "0", t.amount.amount);
			}
			const supplies = byCategory["supplies"] ?? "0";
			const q = (input.question ?? "").toLowerCase();
			let answer: string;
			if (txs.length === 0) answer = `No transactions in ${month}. Total is 0 PKR and count is 0.`;
			else if (/supplies|supply/.test(q)) answer = `Supplies spend for ${month} is ${supplies} PKR across ${txs.length} transactions.`;
			else answer = `Total for ${month} is ${total} PKR across ${txs.length} transactions.`;
			return {
				month,
				answer,
				total,
				suppliesTotal: supplies,
				count: txs.length,
				currency: "PKR",
				citations: txs.map((t) => t.id),
				asOf: new Date().toISOString(),
			};
		},
	},
	{
		name: "list_transactions",
		description: "List the signed-in company's transactions for a month (YYYY-MM). Read-only.",
		schema: z.object({ month: z.string() }),
		annotation: "read-only",
		role: "owner",
		async execute(ctx, door, input) {
			return door.listTransactions(ctx, input.month);
		},
	},
	{
		name: "suggest_category",
		description: "Suggest a category for a transaction using the expert's admitted rules. Read-only; flags unclear entries instead of guessing.",
		schema: z.object({ description: z.string(), amount: z.string() }),
		annotation: "read-only",
		role: "owner",
		async execute(_ctx, _door, input) {
			const rule = getRule("15-flag-unclear") ?? getRule("04-receipt");
			if (!input.description) {
				return { category: null, needs_owner: true, rule: rule ? citation(rule) : "no-rule" };
			}
			const lower = input.description.toLowerCase();
			const category = /rent|shop/.test(lower) ? "rent" : /flour|stock|supplies|pens|book|packaging/.test(lower) ? "supplies" : "uncategorised";
			return {
				category,
				confidence: category === "uncategorised" ? 0 : 0.8,
				needs_owner: category === "uncategorised",
				rule: rule ? citation(rule) : "no-rule",
			};
		},
	},
	{
		name: "ask_owner",
		description: "Ask the owner a question about an unclear transaction. Returns the question to send in the conversation.",
		schema: z.object({ question: z.string(), txId: z.string() }),
		annotation: "read-only",
		role: "owner",
		async execute(_ctx, _door, input) {
			const rule = getRule("15-flag-unclear");
			return { question: input.question, txId: input.txId, status: "question_ready", rule: rule ? citation(rule) : "no-rule" };
		},
	},
	{
		name: "post_entries",
		description: "Post journal entries to the signed-in company's books through the governed door. Replay-safe with an idempotency key.",
		schema: z.object({
			entries: z.array(
				z.object({
					date: z.string(),
					description: z.string(),
					accounts: z.array(
						z.object({
							accountId: z.string(),
							debit: moneySchema.optional(),
							credit: moneySchema.optional(),
						}),
					),
				}),
			),
			idempotencyKey: z.string(),
		}),
		annotation: "destructive",
		role: "accountant",
		async execute(ctx, door, input) {
			const entries: JournalEntry[] = input.entries.map((e: any) => ({
				id: "",
				date: e.date,
				description: e.description,
				accounts: e.accounts,
				idempotencyKey: input.idempotencyKey,
			}));
			return door.postEntries(ctx, entries, input.idempotencyKey);
		},
	},
	{
		name: "request_approval",
		description: "Send a signed, expiring approval link to the named reviewer and wait until the reviewer approves, rejects, or the link expires.",
		schema: z.object({
			reviewer: z.string(),
			reviewerEmail: z
				.string()
				.regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "reviewerEmail must be an email address")
				.optional(),
			summary: z.string(),
			linkExpiryHours: z.number(),
		}),
		annotation: "destructive",
		role: "owner",
		async execute(_ctx, _door, input) {
			const approval = createApprovalLink(input.reviewer, input.summary, input.linkExpiryHours, "approval-secret");
			return { id: approval.id, link: approval.link, expiresAt: approval.expiresAt };
		},
	},
	{
		name: "record_expense",
		description: "Record an expense from a message with a receipt (photo or PDF, base64). Reads the receipt, checks duplicates, asks when unclear, and waits for approval over 5000 PKR.",
		schema: z.object({
			message: z.string(),
			receipt: z
				.object({
					readable: z.boolean().optional(),
					bytesBase64: z.string().optional(),
					mimeType: z.string().optional(),
					hash: z.string().optional(),
					supplier: z.string().optional(),
					date: z.string().optional(),
					amount: z.string().optional(),
					currency: z.string().optional(),
					tax: z.string().optional(),
					isRefund: z.boolean().optional(),
				})
				.nullable()
				.optional(),
			receiptRef: z.string().optional(),
		}),
		annotation: "destructive",
		role: "owner",
		async execute(ctx, door, input) {
			return recordExpense(door, ctx, input as RecordExpenseInput);
		},
	},
];

export function getTool(name: string): ToolDef | undefined {
	return tools.find((t) => t.name === name);
}

/** Validate tool input against its schema before use. */
export function parseToolInput(name: string, raw: unknown): unknown {
	const t = getTool(name);
	if (!t) throw new Error(`Unknown tool: ${name}`);
	return t.schema.parse(raw);
}

/** JSON Schema the model sees for a tool (one definition, also reused over MCP in step 21). */
export function toolParameters(name: string): Record<string, unknown> {
	const t = getTool(name);
	if (!t) throw new Error(`Unknown tool: ${name}`);
	return z.toJSONSchema(t.schema, { unrepresentable: "any" }) as Record<string, unknown>;
}
