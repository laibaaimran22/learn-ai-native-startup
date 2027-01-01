import { describe, it, expect } from "vitest";
import { env } from "cloudflare:workers";
import { NativeNeonAdapter } from "../../src/dsor/native-neon";
import { FakeAdapter } from "../../src/dsor/fake";
import { normalizeDatabaseUrl } from "../../src/record-store";
import type { LedgerPort, TenantContext, Transaction, JournalEntry, ApprovalRecord } from "../../src/dsor/port";

const neonUrl = normalizeDatabaseUrl((env as unknown as { DATABASE_URL?: string }).DATABASE_URL);
if (!neonUrl) throw new Error("DATABASE_URL is required in the test env (.dev.vars) for the native-neon contract suite");

function tx(id: string): Transaction {
	return { id, date: "2026-11-15", description: "Metro Flour", amount: { amount: "4250.00", currency: "PKR" }, category: "supplies" };
}

function entry(key: string): JournalEntry {
	return {
		id: "",
		date: "2026-11-15",
		description: "test entry",
		idempotencyKey: key,
		accounts: [
			{ accountId: "expense:supplies", debit: { amount: "4250.00", currency: "PKR" } },
			{ accountId: "cash", credit: { amount: "4250.00", currency: "PKR" } },
		],
	};
}

async function makeAdapter(type: "neon" | "fake") {
	const tag = crypto.randomUUID().slice(0, 8);
	const ctxA: TenantContext = { companyId: `ct-a-${tag}`, userId: "user-a", role: "owner" };
	const ctxB: TenantContext = { companyId: `ct-b-${tag}`, userId: "user-b", role: "owner" };
	const approval: ApprovalRecord = {
		id: crypto.randomUUID(),
		companyId: ctxA.companyId,
		reviewer: "owner",
		summary: "close",
		status: "approved",
		expiresAt: new Date(Date.now() + 3600_000).toISOString(),
		decidedAt: new Date().toISOString(),
		decision: "approve",
	};
	let adapter: LedgerPort;
	if (type === "neon") {
		const a = new NativeNeonAdapter(neonUrl!);
		await a.seedData(ctxA, {
			member: { role: "owner" },
			accounts: [{ id: crypto.randomUUID(), name: "Cash", type: "asset" }],
			transactions: [tx(crypto.randomUUID())],
		});
		// approvals are worker records; write one for the close test under the tenant.
		await seedNeonApproval(neonUrl!, approval);
		adapter = a;
	} else {
		const a = new FakeAdapter();
		a.seed(ctxA, {
			member: { role: "owner" },
			accounts: [{ id: "acc-1", name: "Cash", type: "asset" }],
			transactions: [{ ...tx("tx-1"), id: "tx-1" }],
		});
		a.seedApproval(approval);
		adapter = a;
	}
	const entriesOf = async (ctx: TenantContext) => {
		if (adapter instanceof NativeNeonAdapter) return adapter.getEntries(ctx);
		return (adapter as FakeAdapter).getEntries(ctx);
	};
	return { adapter, ctxA, ctxB, approval, entriesOf };
}

async function seedNeonApproval(url: string, approval: ApprovalRecord) {
	const { neon } = await import("@neondatabase/serverless");
	const sql = neon(url);
	await sql.transaction([
		sql`SELECT set_config('app.company_id', ${approval.companyId}, true)`,
		sql`INSERT INTO approvals (id, company_id, reviewer, summary, status, link, expires_at, decided_at, decision)
			VALUES (${approval.id}::uuid, ${approval.companyId}, ${approval.reviewer}, ${approval.summary}, ${approval.status}, 'test-link', ${approval.expiresAt}::timestamptz, ${approval.decidedAt ?? null}::timestamptz, ${approval.decision ?? null})
			ON CONFLICT (id) DO NOTHING`,
	]);
}

describe.each(["neon", "fake"] as const)("port contract (%s)", (type) => {
	it("DSoR-21.1: lists accounts for the company", async () => {
		const { adapter, ctxA } = await makeAdapter(type);
		const accounts = await adapter.listAccounts(ctxA);
		expect(accounts).toHaveLength(1);
		expect(accounts[0]!.name).toBe("Cash");
	});

	it("DSoR-21.2: lists transactions for a month", async () => {
		const { adapter, ctxA } = await makeAdapter(type);
		const txs = await adapter.listTransactions(ctxA, "2026-11");
		expect(txs).toHaveLength(1);
		expect(txs[0]!.description).toBe("Metro Flour");
		expect(txs[0]!.amount.amount).toBe("4250.00");
	});

	it("DSoR-21.3: posts entries and returns ids", async () => {
		const { adapter, ctxA, entriesOf } = await makeAdapter(type);
		const result = await adapter.postEntries(ctxA, [entry("key-1")], "key-1");
		expect(result.posted).toBe(true);
		expect(result.ids).toHaveLength(1);
		const stored = await entriesOf(ctxA);
		expect(stored).toHaveLength(1);
		expect(stored[0]!.accounts).toHaveLength(2);
	});

	it("DSoR-21.4: is idempotent: same key returns existing and stores one entry", async () => {
		const { adapter, ctxA, entriesOf } = await makeAdapter(type);
		const first = await adapter.postEntries(ctxA, [entry("key-1")], "key-1");
		const second = await adapter.postEntries(ctxA, [entry("key-1")], "key-1");
		expect(second.posted).toBe(false);
		expect(second.ids[0]).toBe(first.ids[0]);
		expect(await entriesOf(ctxA)).toHaveLength(1);
	});

	it("DSoR-21.5: attaches a document and finds it by hash", async () => {
		const { adapter, ctxA } = await makeAdapter(type);
		await adapter.attachDocument(ctxA, "tx-1", { id: "doc-1", key: "company:test/receipts/hash-1", hash: "hash-1", mimeType: "image/jpeg" });
		const found = await adapter.findDocumentByHash(ctxA, "hash-1");
		expect(found?.key).toBe("company:test/receipts/hash-1");
		expect(found?.mimeType).toBe("image/jpeg");
	});

	it("DSoR-21.6: closes a period with an approval id", async () => {
		const { adapter, ctxA, approval } = await makeAdapter(type);
		const period = await adapter.closePeriod(ctxA, "2026-11", approval.id);
		expect(period.status).toBe("closed");
		expect(period.month).toBe("2026-11");
	});

	it("DSoR-21.10: finds a document by hash within the company only", async () => {
		const { adapter, ctxA, ctxB } = await makeAdapter(type);
		await adapter.attachDocument(ctxA, "tx-1", { id: "doc-1", key: "r2/key", hash: "hash-1" });
		expect((await adapter.findDocumentByHash(ctxA, "hash-1"))?.key).toBe("r2/key");
		expect(await adapter.findDocumentByHash(ctxB, "hash-1")).toBeNull();
	});

	it("DSoR-21.7: cross-tenant: company B cannot see company A's accounts", async () => {
		const { adapter, ctxB } = await makeAdapter(type);
		expect(await adapter.listAccounts(ctxB)).toHaveLength(0);
	});

	it("DSoR-21.8: cross-tenant: company B cannot see company A's transactions", async () => {
		const { adapter, ctxB } = await makeAdapter(type);
		expect(await adapter.listTransactions(ctxB, "2026-11")).toHaveLength(0);
	});

	it("DSoR-21.9: cross-tenant: company B cannot see or post into company A's entries", async () => {
		const { adapter, ctxA, ctxB, entriesOf } = await makeAdapter(type);
		await adapter.postEntries(ctxA, [entry("key-a")], "key-a");
		expect(await entriesOf(ctxB)).toHaveLength(0);
		await adapter.postEntries(ctxB, [entry("key-b")], "key-b");
		expect(await entriesOf(ctxA)).toHaveLength(1);
	});

	it("DSoR-21.11: reads the membership role from the database", async () => {
		const { adapter, ctxA } = await makeAdapter(type);
		expect((await adapter.getMembership(ctxA))?.role).toBe("owner");
		expect(await adapter.getMembership({ ...ctxA, userId: "nobody" })).toBeNull();
	});

	it("DSoR-21.12: finds an entry by idempotency key and reads an approval", async () => {
		const { adapter, ctxA, approval } = await makeAdapter(type);
		await adapter.postEntries(ctxA, [entry("key-find")], "key-find");
		const found = await adapter.findEntryByIdempotencyKey(ctxA, "key-find");
		expect(found?.idempotencyKey).toBe("key-find");
		const a = await adapter.getApproval(ctxA, approval.id);
		expect(a?.status).toBe("approved");
		expect(a?.companyId).toBe(ctxA.companyId);
	});
});
