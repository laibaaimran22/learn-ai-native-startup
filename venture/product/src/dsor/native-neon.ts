import { neon } from "@neondatabase/serverless";
import { normalizeDecimal } from "../receipt";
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

// Native Neon adapter: our own records in Neon (dev branch), under forced row-level security.
// Every query runs in one transaction that sets app.company_id first, so Neon's policy
// can only ever see the signed-in company's rows.
export class NativeNeonAdapter implements LedgerPort {
	private sql: ReturnType<typeof neon>;
	// Count of Neon HTTP transactions (each one holds two SQL statements: set_config + the query).
	queries = 0;

	constructor(connectionString: string) {
		this.sql = neon(connectionString);
	}

	private async query<T = any>(companyId: string, make: (sql: ReturnType<typeof neon>) => any): Promise<T[]> {
		this.queries++;
		const results = await this.sql.transaction([
			this.sql`SELECT set_config('app.company_id', ${companyId}, true)`,
			make(this.sql),
		]);
		const rows = results[results.length - 1];
		return rows as T[];
	}

	async listAccounts(ctx: TenantContext): Promise<Account[]> {
		const rows = await this.query(ctx.companyId, (sql) =>
			sql`SELECT id::text AS id, name, type FROM accounts WHERE company_id = ${ctx.companyId} ORDER BY created_at`,
		);
		return rows as Account[];
	}

	async listTransactions(ctx: TenantContext, month: string): Promise<Transaction[]> {
		const rows = await this.query(ctx.companyId, (sql) =>
			sql`SELECT id::text AS id, to_char(date, 'YYYY-MM-DD') AS date, description,
				amount::text AS amount, currency, category, bank_line_id AS "bankLineId"
				FROM transactions
				WHERE company_id = ${ctx.companyId} AND to_char(date, 'YYYY-MM') = ${month}
				ORDER BY date, created_at`,
		);
		return rows.map((r: any) => ({
			id: r.id,
			date: r.date,
			description: r.description,
			amount: { amount: normalizeDecimal(r.amount) ?? r.amount, currency: r.currency },
			category: r.category ?? null,
			bankLineId: r.bankLineId ?? undefined,
		}));
	}

	async postEntries(ctx: TenantContext, entries: JournalEntry[], idempotencyKey: string, _approvalId?: string): Promise<{ posted: boolean; ids: string[] }> {
		const ids: string[] = [];
		let posted = false;
		for (const entry of entries) {
			const rows = await this.query(ctx.companyId, (sql) =>
				sql`WITH ins AS (
						INSERT INTO journal_entries (company_id, date, description, accounts, idempotency_key)
						VALUES (${ctx.companyId}, ${entry.date}::date, ${entry.description}, ${JSON.stringify(entry.accounts)}::jsonb, ${idempotencyKey})
						ON CONFLICT (company_id, idempotency_key) DO NOTHING
						RETURNING id::text AS id
					)
					SELECT id, true AS inserted FROM ins
					UNION ALL
					SELECT id::text AS id, false AS inserted FROM journal_entries
					WHERE company_id = ${ctx.companyId} AND idempotency_key = ${idempotencyKey} AND NOT EXISTS (SELECT 1 FROM ins)
					LIMIT 1`,
			);
			const row = rows[0];
			if (row) {
				ids.push(row.id);
				if (row.inserted) posted = true;
			}
		}
		return { posted, ids };
	}

	async attachDocument(ctx: TenantContext, txId: string, doc: Document): Promise<void> {
		await this.query(ctx.companyId, (sql) =>
			sql`INSERT INTO documents (company_id, tx_id, key, hash, mime_type)
				VALUES (${ctx.companyId}, ${doc.txId ?? txId}, ${doc.key}, ${doc.hash}, ${doc.mimeType ?? null})
				ON CONFLICT (company_id, hash) DO UPDATE
				SET tx_id = EXCLUDED.tx_id, key = EXCLUDED.key, mime_type = EXCLUDED.mime_type`,
		);
	}

	async findDocumentByHash(ctx: TenantContext, hash: string): Promise<Document | null> {
		const rows = await this.query(ctx.companyId, (sql) =>
			sql`SELECT id::text AS id, key, hash, tx_id AS "txId", mime_type AS "mimeType"
				FROM documents WHERE company_id = ${ctx.companyId} AND hash = ${hash} LIMIT 1`,
		);
		return (rows[0] as Document) ?? null;
	}

	async closePeriod(ctx: TenantContext, month: string, approvalId: string): Promise<Period> {
		const rows = await this.query(ctx.companyId, (sql) =>
			sql`INSERT INTO periods (company_id, month, status, approval_id)
				VALUES (${ctx.companyId}, ${month}, 'closed', ${approvalId}::uuid)
				ON CONFLICT (company_id, month) DO UPDATE
				SET status = 'closed', approval_id = EXCLUDED.approval_id
				RETURNING id::text AS id, month, status, approval_id::text AS "approvalId"`,
		);
		return rows[0] as Period;
	}

	async getMembership(ctx: TenantContext): Promise<Membership | null> {
		const rows = await this.query(ctx.companyId, (sql) =>
			sql`SELECT role FROM members WHERE company_id = ${ctx.companyId} AND user_id = ${ctx.userId} LIMIT 1`,
		);
		if (!rows[0]) return null;
		const role = rows[0].role === "accountant" ? "accountant" : "owner";
		return { role };
	}

	async findEntryByIdempotencyKey(ctx: TenantContext, idempotencyKey: string): Promise<JournalEntry | null> {
		const rows = await this.query(ctx.companyId, (sql) =>
			sql`SELECT id::text AS id, to_char(date, 'YYYY-MM-DD') AS date, description,
				accounts, idempotency_key AS "idempotencyKey"
				FROM journal_entries WHERE company_id = ${ctx.companyId} AND idempotency_key = ${idempotencyKey} LIMIT 1`,
		);
		return (rows[0] as JournalEntry) ?? null;
	}

	async getApproval(ctx: TenantContext, approvalId: string): Promise<ApprovalRecord | null> {
		const rows = await this.query(ctx.companyId, (sql) =>
			sql`SELECT id::text AS id, company_id AS "companyId", reviewer, summary, status,
				expires_at AS "expiresAt", decided_at AS "decidedAt", decision
				FROM approvals WHERE company_id = ${ctx.companyId} AND id = ${approvalId}::uuid LIMIT 1`,
		);
		const r = rows[0];
		if (!r) return null;
		return {
			id: r.id,
			companyId: r.companyId,
			reviewer: r.reviewer,
			summary: r.summary,
			status: r.status,
			expiresAt: typeof r.expiresAt === "string" ? r.expiresAt : new Date(r.expiresAt).toISOString(),
			decidedAt: r.decidedAt ? (typeof r.decidedAt === "string" ? r.decidedAt : new Date(r.decidedAt).toISOString()) : undefined,
			decision: r.decision ?? undefined,
		};
	}

	// ---- Seeding helpers (tests and the jobs script; made-up data only) ----

	async seedData(
		ctx: TenantContext,
		data: { accounts?: Account[]; transactions?: Transaction[]; member?: Membership },
	): Promise<void> {
		if (data.member) {
			await this.query(ctx.companyId, (sql) =>
				sql`INSERT INTO members (company_id, user_id, role)
					VALUES (${ctx.companyId}, ${ctx.userId}, ${data.member!.role})
					ON CONFLICT (company_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
			);
		}
		for (const a of data.accounts ?? []) {
			await this.query(ctx.companyId, (sql) =>
				sql`INSERT INTO accounts (id, company_id, name, type)
					VALUES (${a.id}::uuid, ${ctx.companyId}, ${a.name}, ${a.type})
					ON CONFLICT (id) DO NOTHING`,
			);
		}
		for (const t of data.transactions ?? []) {
			await this.query(ctx.companyId, (sql) =>
				sql`INSERT INTO transactions (id, company_id, date, description, amount, currency, category, bank_line_id)
					VALUES (${t.id}::uuid, ${ctx.companyId}, ${t.date}::date, ${t.description}, ${t.amount.amount}::numeric, ${t.amount.currency}, ${t.category ?? null}, ${t.bankLineId ?? null})
					ON CONFLICT (id) DO NOTHING`,
			);
		}
	}

	async getEntries(ctx: TenantContext): Promise<JournalEntry[]> {
		const rows = await this.query(ctx.companyId, (sql) =>
			sql`SELECT id::text AS id, to_char(date, 'YYYY-MM-DD') AS date, description,
				accounts, idempotency_key AS "idempotencyKey"
				FROM journal_entries WHERE company_id = ${ctx.companyId} ORDER BY created_at`,
		);
		return rows as JournalEntry[];
	}

	async getPeriods(ctx: TenantContext): Promise<Period[]> {
		const rows = await this.query(ctx.companyId, (sql) =>
			sql`SELECT id::text AS id, month, status, approval_id::text AS "approvalId"
				FROM periods WHERE company_id = ${ctx.companyId} ORDER BY month`,
		);
		return rows as Period[];
	}
}
