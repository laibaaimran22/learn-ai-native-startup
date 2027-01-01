import { describe, it, expect } from "vitest";
import { FakeAdapter } from "../src/dsor/fake";
import { GovernedDoor, type AuditRow } from "../src/dsor/door";
import type { TenantContext, JournalEntry, LedgerPort } from "../src/dsor/port";

const owner: TenantContext = { companyId: "company-a", userId: "user-owner", role: "owner" };
const accountant: TenantContext = { companyId: "company-a", userId: "user-acc", role: "accountant" };
const outsider: TenantContext = { companyId: "company-a", userId: "user-other", role: "owner" };

function line(amount: string, currency = "PKR") {
	return [
		{ accountId: "expense:supplies", debit: { amount, currency } },
		{ accountId: "cash", credit: { amount, currency } },
	];
}

function entry(key: string, amount = "2000", currency = "PKR"): JournalEntry {
	return { id: "", date: "2026-11-15", description: "test", idempotencyKey: key, accounts: line(amount, currency) };
}

function setup(options: { id?: string; expiresAt?: number } = {}) {
	const adapter = new FakeAdapter();
	adapter.seed(owner, { member: { role: "owner" } });
	adapter.seed(accountant, { member: { role: "accountant" } });
	adapter.seed(owner, { transactions: [{ id: "tx-1", date: "2026-11-15", description: "Metro Flour", amount: { amount: "4250.00", currency: "PKR" }, category: "supplies" }] });
	const audit: AuditRow[] = [];
	const door = new GovernedDoor(adapter, { audit: (row) => void audit.push(row) });
	const approvalId = options.id ?? crypto.randomUUID();
	adapter.seedApproval({
		id: approvalId,
		companyId: "company-a",
		reviewer: "owner",
		summary: "approve expense",
		status: "approved",
		expiresAt: new Date(options.expiresAt ?? Date.now() + 3600_000).toISOString(),
	});
	return { adapter, audit, door, approvalId };
}

describe("DSoR door pipeline (step 18 hard tests)", () => {
	it("refuses a user with no membership and records the refusal before answering", async () => {
		const { door, audit, adapter } = setup();
		const result = await door.postEntries(outsider, [entry("k-outsider")], "k-outsider");
		expect(result.outcome).toBe("REFUSED");
		expect(result.reason).toContain("no membership");
		expect(adapter.getEntries(owner)).toHaveLength(0);
		expect(audit.some((r) => r.action === "postEntries" && r.decision.allowed === false)).toBe(true);
	});

	it("authority comes from the database, not from ctx.role", async () => {
		const { door } = setup();
		const spoofed: TenantContext = { companyId: "company-a", userId: "user-other", role: "owner" };
		const result = await door.postEntries(spoofed, [entry("k-spoof")], "k-spoof");
		expect(result.outcome).toBe("REFUSED");
	});

	it("records the decision and the intent before the port call, and evidence after", async () => {
		const adapter = new FakeAdapter();
		adapter.seed(owner, { member: { role: "owner" } });
		const order: string[] = [];
		const spy: LedgerPort = {
			listAccounts: (c) => adapter.listAccounts(c),
			listTransactions: (c, m) => adapter.listTransactions(c, m),
			postEntries: async (c, e, k, a) => {
				order.push("port.postEntries");
				return adapter.postEntries(c, e, k, a);
			},
			attachDocument: (c, t, d) => adapter.attachDocument(c, t, d),
			findDocumentByHash: (c, h) => adapter.findDocumentByHash(c, h),
			closePeriod: (c, m, a) => adapter.closePeriod(c, m, a),
			getMembership: (c) => adapter.getMembership(c),
			findEntryByIdempotencyKey: (c, k) => adapter.findEntryByIdempotencyKey(c, k),
			getApproval: (c, id) => adapter.getApproval(c, id),
		};
		const door = new GovernedDoor(spy, {
			audit: (row) => {
				if (row.action === "postEntries") order.push(`decision:${row.decision.allowed}`);
				if (row.action === "postEntries.intent") order.push(`intent:${row.decision.status}`);
				if (row.action === "postEntries.evidence") order.push("evidence");
			},
		});
		const result = await door.postEntries(owner, [entry("k-order")], "k-order");
		expect(result.outcome).toBe("POSTED");
		expect(order).toEqual(["decision:true", "intent:pending", "port.postEntries", "intent:completed", "evidence"]);
	});

	it("refuses an entry over 5000 PKR without an approved approval", async () => {
		const { door, audit, adapter } = setup();
		const noApproval = await door.postEntries(owner, [entry("k-big", "9000")], "k-big");
		expect(noApproval.outcome).toBe("REFUSED");
		expect(noApproval.reason).toBe("approval required");

		const pendingId = crypto.randomUUID();
		adapter.seedApproval({ id: pendingId, companyId: "company-a", reviewer: "owner", summary: "x", status: "pending", expiresAt: new Date(Date.now() + 3600_000).toISOString() });
		const pending = await door.postEntries(owner, [entry("k-big2", "9000")], "k-big2", { approvalId: pendingId });
		expect(pending.outcome).toBe("REFUSED");
		expect(pending.reason).toContain("pending");

		const rejectedId = crypto.randomUUID();
		adapter.seedApproval({ id: rejectedId, companyId: "company-a", reviewer: "owner", summary: "x", status: "rejected", expiresAt: new Date(Date.now() + 3600_000).toISOString() });
		const rejected = await door.postEntries(owner, [entry("k-big3", "9000")], "k-big3", { approvalId: rejectedId });
		expect(rejected.outcome).toBe("REFUSED");
		expect(rejected.reason).toContain("rejected");

		expect(adapter.getEntries(owner)).toHaveLength(0);
		expect(audit.filter((r) => r.action === "postEntries" && r.decision.allowed === false).length).toBeGreaterThanOrEqual(3);
	});

	it("posts over 5000 PKR with an approved approval", async () => {
		const { door, adapter, approvalId } = setup();
		const result = await door.postEntries(owner, [entry("k-approved", "9000")], "k-approved", { approvalId });
		expect(result.outcome).toBe("POSTED");
		expect(adapter.getEntries(owner)).toHaveLength(1);
	});

	it("refuses an expired approval", async () => {
		const { door, adapter, approvalId } = setup({ expiresAt: Date.now() - 1000 });
		const result = await door.postEntries(owner, [entry("k-exp", "9000")], "k-exp", { approvalId });
		expect(result.outcome).toBe("REFUSED");
		expect(result.reason).toBe("approval expired");
		expect(adapter.getEntries(owner)).toHaveLength(0);
	});

	it("refuses another currency without review", async () => {
		const { door } = setup();
		const result = await door.postEntries(owner, [entry("k-usd", "200", "USD")], "k-usd");
		expect(result.outcome).toBe("REFUSED");
		expect(result.reason).toContain("USD");
	});

	it("crash after posting: OUTCOME_UNKNOWN, reconcile settles it, retry never posts twice", async () => {
		const adapter = new FakeAdapter();
		adapter.seed(owner, { member: { role: "owner" } });
		let crashOnce = true;
		const crashPort: LedgerPort = {
			listAccounts: (c) => adapter.listAccounts(c),
			listTransactions: (c, m) => adapter.listTransactions(c, m),
			postEntries: async (c, e, k, a) => {
				const result = await adapter.postEntries(c, e, k, a);
				if (crashOnce) {
					crashOnce = false;
					throw new Error("process died after writing the entry");
				}
				return result;
			},
			attachDocument: (c, t, d) => adapter.attachDocument(c, t, d),
			findDocumentByHash: (c, h) => adapter.findDocumentByHash(c, h),
			closePeriod: (c, m, a) => adapter.closePeriod(c, m, a),
			getMembership: (c) => adapter.getMembership(c),
			findEntryByIdempotencyKey: (c, k) => adapter.findEntryByIdempotencyKey(c, k),
			getApproval: (c, id) => adapter.getApproval(c, id),
		};
		const am = crypto.randomUUID();
		adapter.seedApproval({ id: am, companyId: "company-a", reviewer: "owner", summary: "x", status: "approved", expiresAt: new Date(Date.now() + 3600_000).toISOString() });
		void am;
		const door1 = new GovernedDoor(crashPort);
		const first = await door1.postEntries(owner, [entry("k-crash", "9000")], "k-crash", { approvalId: am });
		expect(first.outcome).toBe("OUTCOME_UNKNOWN");
		expect(adapter.getEntries(owner)).toHaveLength(1);

		// Settled by reconciliation against the port, never by guessing.
		const settled = await door1.reconcilePost(owner, "k-crash");
		expect(settled.settled).toBe(true);

		// A fresh door object after restart retries with the same key: no second post.
		const door2 = new GovernedDoor(crashPort);
		const retry = await door2.postEntries(owner, [entry("k-crash", "9000")], "k-crash", { approvalId: am });
		expect(retry.outcome).toBe("ALREADY_POSTED");
		expect(retry.posted).toBe(false);
		expect(adapter.getEntries(owner)).toHaveLength(1);
	});

	it("never closes a month without an approved owner sign-off", async () => {
		const { door, adapter, approvalId } = setup();
		const noApproval = await door.closePeriod(owner, "2026-11", "");
		expect(noApproval.status).toBe("open");

		const rejectedId = crypto.randomUUID();
		adapter.seedApproval({ id: rejectedId, companyId: "company-a", reviewer: "owner", summary: "x", status: "rejected", expiresAt: new Date(Date.now() + 3600_000).toISOString() });
		const rejected = await door.closePeriod(owner, "2026-11", rejectedId);
		expect(rejected.status).toBe("open");

		const closed = await door.closePeriod(owner, "2026-11", approvalId);
		expect(closed.status).toBe("closed");
		expect(adapter.getPeriods(owner)[0]?.approvalId).toBe(approvalId);
	});

	it("cross-tenant: company B reads nothing through the door", async () => {
		const { door } = setup();
		const other: TenantContext = { companyId: "company-b", userId: "user-b", role: "owner" };
		expect(await door.listTransactions(other, "2026-11")).toHaveLength(0);
	});
});
