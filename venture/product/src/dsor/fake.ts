import type {
	LedgerPort,
	TenantContext,
	Account,
	Transaction,
	JournalEntry,
	Document,
	Period,
	ApprovalRecord,
	Membership,
} from "./port";

// In-memory fake adapter for tests. Company isolation is enforced by keying on ctx.companyId.
export class FakeAdapter implements LedgerPort {
	private accounts = new Map<string, Account[]>();
	private transactions = new Map<string, Transaction[]>();
	private entries = new Map<string, JournalEntry[]>();
	private documents = new Map<string, Document[]>();
	private periods = new Map<string, Period[]>();
	private members = new Map<string, Membership>(); // key: companyId|userId
	private approvals = new Map<string, ApprovalRecord>(); // key: companyId|id

	async listAccounts(ctx: TenantContext): Promise<Account[]> {
		return this.accounts.get(ctx.companyId) ?? [];
	}

	async listTransactions(ctx: TenantContext, month: string): Promise<Transaction[]> {
		const txs = this.transactions.get(ctx.companyId) ?? [];
		return txs.filter((t) => t.date.startsWith(month));
	}

	async postEntries(ctx: TenantContext, entries: JournalEntry[], idempotencyKey: string, approvalId?: string): Promise<{ posted: boolean; ids: string[] }> {
		const existing = this.entries.get(ctx.companyId) ?? [];
		const already = existing.find((e) => e.idempotencyKey === idempotencyKey);
		if (already) return { posted: false, ids: [already.id] };
		const ids: string[] = [];
		for (const entry of entries) {
			const id = `entry-${crypto.randomUUID()}`;
			existing.push({ ...entry, id, idempotencyKey });
			ids.push(id);
		}
		this.entries.set(ctx.companyId, existing);
		if (approvalId) {
			const a = this.approvals.get(`${ctx.companyId}|${approvalId}`);
			if (a) a.status = a.status === "approved" ? "approved" : a.status;
		}
		return { posted: true, ids };
	}

	async attachDocument(ctx: TenantContext, txId: string, doc: Document): Promise<void> {
		const docs = this.documents.get(ctx.companyId) ?? [];
		const saved = { ...doc, txId: doc.txId ?? txId };
		const i = docs.findIndex((d) => d.hash === saved.hash);
		if (i >= 0) docs[i] = saved;
		else docs.push(saved);
		this.documents.set(ctx.companyId, docs);
	}

	async findDocumentByHash(ctx: TenantContext, hash: string): Promise<Document | null> {
		const docs = this.documents.get(ctx.companyId) ?? [];
		return docs.find((d) => d.hash === hash) ?? null;
	}

	async closePeriod(ctx: TenantContext, month: string, approvalId: string): Promise<Period> {
		const periods = this.periods.get(ctx.companyId) ?? [];
		const p: Period = { id: `period-${month}`, month, status: "closed", approvalId };
		const i = periods.findIndex((x) => x.month === month);
		if (i >= 0) periods[i] = p;
		else periods.push(p);
		this.periods.set(ctx.companyId, periods);
		return p;
	}

	async getMembership(ctx: TenantContext): Promise<Membership | null> {
		return this.members.get(`${ctx.companyId}|${ctx.userId}`) ?? null;
	}

	async findEntryByIdempotencyKey(ctx: TenantContext, idempotencyKey: string): Promise<JournalEntry | null> {
		const existing = this.entries.get(ctx.companyId) ?? [];
		return existing.find((e) => e.idempotencyKey === idempotencyKey) ?? null;
	}

	async getApproval(ctx: TenantContext, approvalId: string): Promise<ApprovalRecord | null> {
		return this.approvals.get(`${ctx.companyId}|${approvalId}`) ?? null;
	}

	// ---- Test helpers ----

	seed(ctx: TenantContext, data: { accounts?: Account[]; transactions?: Transaction[]; member?: Membership }): void {
		if (data.accounts) this.accounts.set(ctx.companyId, data.accounts);
		if (data.transactions) this.transactions.set(ctx.companyId, data.transactions);
		if (data.member) this.members.set(`${ctx.companyId}|${ctx.userId}`, data.member);
	}

	seedMember(companyId: string, userId: string, role: "owner" | "accountant"): void {
		this.members.set(`${companyId}|${userId}`, { role });
	}

	seedApproval(record: ApprovalRecord): void {
		this.approvals.set(`${record.companyId}|${record.id}`, { ...record });
	}

	getEntries(ctx: TenantContext): JournalEntry[] {
		return this.entries.get(ctx.companyId) ?? [];
	}

	getPeriods(ctx: TenantContext): Period[] {
		return this.periods.get(ctx.companyId) ?? [];
	}
}
