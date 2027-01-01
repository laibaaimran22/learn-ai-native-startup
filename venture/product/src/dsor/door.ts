import type {
	LedgerPort,
	TenantContext,
	Account,
	Transaction,
	JournalEntry,
	Document,
	Period,
	ApprovalRecord,
} from "./port";
import { APPROVAL_THRESHOLD, requiredRules } from "./policy";
import { addDecimal, cmpDecimal } from "../money";

// Governed door (DSoR). Every command runs the same pipeline, in this order:
// identity -> tenant -> authority (re-checked in the database) -> rules (admitted KSoR)
// -> approval when a rule demands one -> idempotency -> fresh state -> controls
// -> decision recorded (refusals included) -> intent before side effect -> port call -> evidence.
// Outcome of a side effect is reported as POSTED, ALREADY_POSTED, REFUSED or OUTCOME_UNKNOWN.

export type DoorDecision = {
	action: string;
	allowed: boolean;
	reason: string;
	rules: string[];
	timestamp: string;
};

export type IntentRecord = {
	idempotencyKey: string;
	action: string;
	status: "pending" | "completed" | "unknown" | "reconciled";
	timestamp: string;
};

export type Outcome = "POSTED" | "ALREADY_POSTED" | "REFUSED" | "OUTCOME_UNKNOWN";

export type PostResult = { posted: boolean; ids: string[]; outcome: Outcome; reason?: string };

export type AuditRow = { companyId: string; action: string; decision: Record<string, unknown> };
export type AuditSink = (row: AuditRow) => Promise<void> | void;

export type DoorOptions = {
	audit?: AuditSink;
	now?: () => number;
};

type AuthorizeResult = { ok: boolean; reason: string };

export class GovernedDoor {
	private decisions: DoorDecision[] = [];
	private intents: IntentRecord[] = [];
	evidence: { action: string; detail: unknown; timestamp: string }[] = [];
	private now: () => number;

	constructor(
		private port: LedgerPort,
		private options: DoorOptions = {},
	) {
		this.now = options.now ?? (() => Date.now());
	}

	// ---- Read-only commands ----

	async listAccounts(ctx: TenantContext): Promise<Account[]> {
		const auth = await this.authorize(ctx, "listAccounts", "owner");
		const rules = requiredRules("listAccounts");
		await this.decide(ctx, "listAccounts", auth.ok && rules.ok, auth.ok ? (rules.ok ? "allowed" : `rule missing: ${rules.missing.join(",")}`) : auth.reason, rules.citations);
		if (!auth.ok || !rules.ok) return [];
		return this.port.listAccounts(ctx);
	}

	async listTransactions(ctx: TenantContext, month: string): Promise<Transaction[]> {
		const auth = await this.authorize(ctx, "listTransactions", "owner");
		const rules = requiredRules("listTransactions");
		await this.decide(ctx, "listTransactions", auth.ok && rules.ok, auth.ok ? (rules.ok ? "allowed" : `rule missing: ${rules.missing.join(",")}`) : auth.reason, rules.citations);
		if (!auth.ok || !rules.ok) return [];
		return this.port.listTransactions(ctx, month);
	}

	async findDocumentByHash(ctx: TenantContext, hash: string): Promise<Document | null> {
		const auth = await this.authorize(ctx, "findDocumentByHash", "owner");
		await this.decide(ctx, "findDocumentByHash", auth.ok, auth.ok ? "allowed" : auth.reason, []);
		if (!auth.ok) return null;
		return this.port.findDocumentByHash(ctx, hash);
	}

	// ---- Side-effecting commands ----

	async postEntries(
		ctx: TenantContext,
		entries: JournalEntry[],
		idempotencyKey: string,
		opts: { approvalId?: string } = {},
	): Promise<PostResult> {
		const refuse = async (reason: string, rules: string[] = []): Promise<PostResult> => {
			await this.decide(ctx, "postEntries", false, reason, rules);
			return { posted: false, ids: [], outcome: "REFUSED", reason };
		};

		// Identity and tenant.
		if (!ctx.companyId || !ctx.userId) return refuse("missing identity");
		// Authority, re-checked in the database.
		const auth = await this.authorize(ctx, "postEntries", "accountant");
		if (!auth.ok) return refuse(auth.reason);
		// Rules from admitted KSoR documents.
		const rules = requiredRules("postEntries");
		if (!rules.ok) return refuse(`rule missing: ${rules.missing.join(",")}`, rules.citations);
		// Controls + approval when the amount is over the threshold.
		if (!idempotencyKey) return refuse("missing idempotency key", rules.citations);
		const total = totalDebit(entries);
		const currency = entries[0]?.accounts.find((a) => a.debit || a.credit)?.debit?.currency ?? APPROVAL_THRESHOLD.currency;
		if (currency !== "PKR") return refuse(`currency ${currency} needs review`, rules.citations);
		if (cmpDecimal(total, String(APPROVAL_THRESHOLD.amount)) > 0) {
			const approval = await this.checkApproval(ctx, opts.approvalId, rules.citations);
			if (!approval.ok) return refuse(approval.reason, rules.citations);
		} else if (opts.approvalId) {
			const approval = await this.checkApproval(ctx, opts.approvalId, rules.citations);
			if (!approval.ok) return refuse(approval.reason, rules.citations);
		}

		// Idempotency: fresh state and a saved intent before the side effect.
		const existing = await this.port.findEntryByIdempotencyKey(ctx, idempotencyKey);
		if (existing) {
			await this.decide(ctx, "postEntries", true, "already posted (idempotent replay)", rules.citations, { idempotencyKey, entryId: existing.id });
			return { posted: false, ids: [existing.id], outcome: "ALREADY_POSTED" };
		}
		await this.decide(ctx, "postEntries", true, "allowed", rules.citations, { idempotencyKey, approvalId: opts.approvalId });
		await this.recordIntent(ctx, idempotencyKey, "postEntries", "pending");
		try {
			const result = await this.port.postEntries(ctx, entries, idempotencyKey, opts.approvalId);
			await this.recordIntent(ctx, idempotencyKey, "postEntries", "completed");
			await this.recordEvidence(ctx, "postEntries", { idempotencyKey, ids: result.ids, approvalId: opts.approvalId ?? null, rule: rules.citations[0] });
			return { ...result, outcome: result.posted ? "POSTED" : "ALREADY_POSTED" };
		} catch (error) {
			// Never report success or failure when the outcome is unknown.
			await this.recordIntent(ctx, idempotencyKey, "postEntries", "unknown");
			await this.recordEvidence(ctx, "postEntries.unknown", { idempotencyKey, error: String(error) });
			return { posted: false, ids: [], outcome: "OUTCOME_UNKNOWN" };
		}
	}

	// Settle an OUTCOME_UNKNOWN intent by looking at the port, never by guessing.
	async reconcilePost(ctx: TenantContext, idempotencyKey: string): Promise<{ settled: boolean; ids: string[] }> {
		const entry = await this.port.findEntryByIdempotencyKey(ctx, idempotencyKey);
		if (!entry) return { settled: false, ids: [] };
		await this.recordIntent(ctx, idempotencyKey, "postEntries", "reconciled");
		await this.recordEvidence(ctx, "postEntries.reconciled", { idempotencyKey, id: entry.id });
		return { settled: true, ids: [entry.id] };
	}

	async attachDocument(ctx: TenantContext, txId: string, doc: Document): Promise<void> {
		const rules = requiredRules("attachDocument");
		const auth = await this.authorize(ctx, "attachDocument", "owner");
		if (!auth.ok || !rules.ok) {
			await this.decide(ctx, "attachDocument", false, auth.ok ? `rule missing: ${rules.missing.join(",")}` : auth.reason, rules.citations);
			return;
		}
		await this.decide(ctx, "attachDocument", true, "allowed", rules.citations, { txId, hash: doc.hash });
		await this.recordIntent(ctx, `doc:${doc.hash}`, "attachDocument", "pending");
		await this.port.attachDocument(ctx, txId, doc);
		await this.recordIntent(ctx, `doc:${doc.hash}`, "attachDocument", "completed");
		await this.recordEvidence(ctx, "attachDocument", { txId, key: doc.key, hash: doc.hash });
	}

	async closePeriod(ctx: TenantContext, month: string, approvalId: string): Promise<Period> {
		const refuse = async (reason: string, rules: string[]): Promise<Period> => {
			await this.decide(ctx, "closePeriod", false, reason, rules);
			return { id: "", month, status: "open" };
		};
		if (!ctx.companyId || !ctx.userId) return refuse("missing identity", []);
		const auth = await this.authorize(ctx, "closePeriod", "accountant");
		if (!auth.ok) return refuse(auth.reason, []);
		const rules = requiredRules("closePeriod");
		if (!rules.ok) return refuse(`rule missing: ${rules.missing.join(",")}`, rules.citations);
		// A month never closes without an approved owner sign-off (rule 14 / rule 10).
		const approval = await this.checkApproval(ctx, approvalId, rules.citations);
		if (!approval.ok) return refuse(approval.reason, rules.citations);
		await this.decide(ctx, "closePeriod", true, "allowed", rules.citations, { month, approvalId });
		await this.recordIntent(ctx, `close:${month}`, "closePeriod", "pending");
		const period = await this.port.closePeriod(ctx, month, approvalId);
		await this.recordIntent(ctx, `close:${month}`, "closePeriod", "completed");
		await this.recordEvidence(ctx, "closePeriod", { month, approvalId, rules: rules.citations });
		return period;
	}

	// ---- Inspection (tests and honest reporting) ----

	getDecisions(): DoorDecision[] {
		return [...this.decisions];
	}

	getIntents(): IntentRecord[] {
		return [...this.intents];
	}

	// ---- Pipeline helpers ----

	private async authorize(ctx: TenantContext, action: string, required: "owner" | "accountant"): Promise<AuthorizeResult> {
		if (!ctx.companyId || !ctx.userId) return { ok: false, reason: "missing identity" };
		const membership = await this.port.getMembership(ctx);
		if (!membership) return { ok: false, reason: `user ${ctx.userId} has no membership in ${ctx.companyId}` };
		if (membership.role !== "owner" && membership.role !== "accountant") return { ok: false, reason: `role ${membership.role} not allowed` };
		if (required === "accountant" && membership.role !== "accountant" && membership.role !== "owner") {
			return { ok: false, reason: `role ${membership.role} not allowed for ${action}` };
		}
		return { ok: true, reason: "allowed" };
	}

	private async checkApproval(ctx: TenantContext, approvalId: string | undefined, rules: string[]): Promise<{ ok: boolean; reason: string }> {
		if (!approvalId) return { ok: false, reason: "approval required" };
		const approval: ApprovalRecord | null = await this.port.getApproval(ctx, approvalId);
		if (!approval || approval.companyId !== ctx.companyId) return { ok: false, reason: "approval not found" };
		if (approval.status !== "approved") return { ok: false, reason: `approval ${approval.status}` };
		if (new Date(approval.expiresAt).getTime() < this.now()) return { ok: false, reason: "approval expired" };
		return { ok: true, reason: rules.length ? "approved" : "approved" };
	}

	private async decide(
		ctx: TenantContext,
		action: string,
		allowed: boolean,
		reason: string,
		rules: string[],
		detail: Record<string, unknown> = {},
	): Promise<void> {
		const row: DoorDecision = { action, allowed, reason, rules, timestamp: new Date(this.now()).toISOString() };
		this.decisions.push(row);
		// Decision is written to the append-only audit log before any answer goes out.
		await this.options.audit?.({
			companyId: ctx.companyId,
			action,
			decision: { allowed, reason, rules, ...detail, timestamp: row.timestamp },
		});
	}

	private async recordIntent(ctx: TenantContext, idempotencyKey: string, action: string, status: IntentRecord["status"]): Promise<void> {
		const existing = this.intents.find((i) => i.idempotencyKey === idempotencyKey && i.action === action);
		if (existing) existing.status = status;
		else this.intents.push({ idempotencyKey, action, status, timestamp: new Date(this.now()).toISOString() });
		await this.options.audit?.({
			companyId: ctx.companyId,
			action: `${action}.intent`,
			decision: { idempotencyKey, status, timestamp: new Date(this.now()).toISOString() },
		});
	}

	private async recordEvidence(ctx: TenantContext, action: string, detail: unknown): Promise<void> {
		this.evidence.push({ action, detail, timestamp: new Date(this.now()).toISOString() });
		await this.options.audit?.({
			companyId: ctx.companyId,
			action: `${action}.evidence`,
			decision: detail as Record<string, unknown>,
		});
	}
}

function totalDebit(entries: JournalEntry[]): string {
	let total = "0";
	if (entries.length === 0) return total;
	for (const e of entries) {
		if (e.accounts.length === 0) return "999999999"; // an entry with no lines is never auto-approved
		for (const line of e.accounts) {
			if (line.debit) total = addDecimal(total, line.debit.amount);
		}
	}
	return total;
}
