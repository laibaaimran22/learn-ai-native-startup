import { describe, it, expect } from "vitest";
import { FakeAdapter } from "../src/dsor/fake";
import { GovernedDoor } from "../src/dsor/door";
import { recordExpense, recordExpenseApproved } from "../src/record-expense";
import { sha256Hex } from "../src/receipt";
import type { TenantContext } from "../src/dsor/port";

const ctx: TenantContext = { companyId: "company-a", userId: "user-a", role: "owner" };

function fresh() {
	const adapter = new FakeAdapter();
	adapter.seed(ctx, { member: { role: "owner" } });
	return { adapter, door: new GovernedDoor(adapter) };
}

const receipt = (over: Record<string, unknown> = {}) => ({
	readable: true,
	hash: "h-default",
	supplier: "Metro Flour",
	date: "2026-11-15",
	amount: "4250",
	currency: "PKR",
	...over,
});

describe("record_expense", () => {
	it("asks the owner when there is no receipt", async () => {
		const { door } = fresh();
		const r = await recordExpense(door, ctx, { message: "paid Metro Flour", receipt: null });
		expect(r.status).toBe("asks_owner");
	});

	it("asks the owner when the receipt is unreadable", async () => {
		const { door } = fresh();
		const r = await recordExpense(door, ctx, { message: "paid Metro Flour", receipt: { readable: false } });
		expect(r.status).toBe("asks_owner");
	});

	it("asks the owner when a field is missing", async () => {
		const { door } = fresh();
		const r = await recordExpense(door, ctx, {
			message: "paid",
			receipt: receipt({ amount: undefined }),
		});
		expect(r.status).toBe("asks_owner");
		if (r.status === "asks_owner") expect(r.question).toContain("amount");
	});

	it("asks the owner to confirm a receipt in another currency", async () => {
		const { door } = fresh();
		const r = await recordExpense(door, ctx, { message: "paid", receipt: receipt({ currency: "USD", hash: "h-usd" }) });
		expect(r.status).toBe("asks_owner");
		if (r.status === "asks_owner") expect(r.question).toContain("USD");
	});

	it("flags a duplicate receipt by file hash", async () => {
		const { door } = fresh();
		const r1 = await recordExpense(door, ctx, { message: "paid", receipt: receipt({ hash: "h-1" }) });
		expect(r1.status).toBe("recorded");
		const r2 = await recordExpense(door, ctx, { message: "paid again", receipt: receipt({ hash: "h-1" }) });
		expect(r2.status).toBe("possible_duplicate");
	});

	it("flags a duplicate by supplier, date and amount (existing bank line)", async () => {
		const { adapter, door } = fresh();
		adapter.seed(ctx, {
			transactions: [
				{ id: "tx-1", date: "2026-11-15", description: "Metro Flour", amount: { amount: "4250.00", currency: "PKR" }, category: "supplies" },
			],
		});
		const r = await recordExpense(door, ctx, { message: "paid", receipt: receipt({ hash: "h-2" }) });
		expect(r.status).toBe("possible_duplicate");
	});

	it("records a normal expense through the door with receipt evidence and R2 key", async () => {
		const { adapter, door } = fresh();
		const puts: { key: string; mime: string }[] = [];
		const r = await recordExpense(
			door,
			ctx,
			{ message: "paid Metro Flour 4250", receipt: receipt({ hash: "h-4" }) },
			{ putReceipt: async (key, _bytes, mime) => void puts.push({ key, mime }) },
		);
		expect(r.status).toBe("recorded");
		if (r.status === "recorded") {
			expect(r.outcome).toBe("POSTED");
			expect(r.ids).toHaveLength(1);
			const doc = await adapter.findDocumentByHash(ctx, "h-4");
			expect(doc?.key).toBe("company:company-a/receipts/h-4");
			expect(r.r2Key).toBe("company:company-a/receipts/h-4");
		}
		expect(adapter.getEntries(ctx)).toHaveLength(1);
		expect(adapter.getEntries(ctx)[0]!.accounts).toHaveLength(2);
		// Door recorded decision and intent.
		expect(door.getDecisions().some((d) => d.action === "postEntries" && d.allowed)).toBe(true);
		expect(door.getIntents().some((i) => i.status === "completed")).toBe(true);
	});

	it("reads receipt bytes (image) through the vision reader and stores them in R2", async () => {
		const { adapter, door } = fresh();
		const bytes = new Uint8Array([1, 2, 3, 4]);
		const hash = await sha256Hex(bytes);
		const puts: { key: string; bytes: Uint8Array; mime: string }[] = [];
		const r = await recordExpense(
			door,
			ctx,
			{ message: "paid", receipt: { bytes, mimeType: "image/jpeg" } },
			{
				reader: {
					async read() {
						return { supplier: "Metro Flour", date: "2026-11-15", amount: "4250", currency: "PKR", tax: "0" };
					},
				},
				putReceipt: async (key, b, mime) => void puts.push({ key, bytes: b, mime }),
			},
		);
		expect(r.status).toBe("recorded");
		expect(puts).toHaveLength(1);
		expect(puts[0]!.key).toBe(`company:company-a/receipts/${hash}`);
		expect(puts[0]!.mime).toBe("image/jpeg");
		expect(puts[0]!.bytes.length).toBe(4);
		expect((await adapter.findDocumentByHash(ctx, hash))?.hash).toBe(hash);
	});

	it("asks when the image reader cannot read the receipt", async () => {
		const { door } = fresh();
		const r = await recordExpense(
			door,
			ctx,
			{ message: "paid", receipt: { bytes: new Uint8Array([9, 9]), mimeType: "image/jpeg" } },
			{
				reader: {
					async read() {
						throw new Error("not a receipt");
					},
				},
			},
		);
		expect(r.status).toBe("asks_owner");
	});

	it("records a refund as a negative entry", async () => {
		const { adapter, door } = fresh();
		const r = await recordExpense(door, ctx, {
			message: "refund from Metro Flour",
			receipt: receipt({ hash: "h-refund", amount: "2000", isRefund: true }),
		});
		expect(r.status).toBe("recorded");
		if (r.status === "recorded") expect(r.amount).toBe("-2000");
		const entries = adapter.getEntries(ctx);
		expect(entries[0]!.accounts[0]!.debit?.amount).toBe("-2000");
	});

	it("waits for approval when over 5000 PKR, and posts only after approve", async () => {
		const { adapter, door } = fresh();
		const input = { message: "paid Big Supplier", receipt: receipt({ hash: "h-big", supplier: "Big Supplier", amount: "9000" }) };
		const first = await recordExpense(door, ctx, input);
		expect(first.status).toBe("waits_for_approval");
		if (first.status !== "waits_for_approval") return;
		expect(adapter.getEntries(ctx)).toHaveLength(0);

		// Reviewer approves: the approval record is approved in the database.
		adapter.seedApproval({
			id: first.approvalId,
			companyId: ctx.companyId,
			reviewer: "owner",
			summary: "big expense",
			status: "approved",
			expiresAt: new Date(Date.now() + 3600_000).toISOString(),
			decision: "approve",
		});
		const after = await recordExpenseApproved(door, ctx, input, first.approvalId, "approve");
		expect(after.status).toBe("recorded");
		if (after.status === "recorded") expect(after.posted).toBe(true);
		expect(adapter.getEntries(ctx)).toHaveLength(1);
	});

	it("stops cleanly on reject: nothing is posted", async () => {
		const { adapter, door } = fresh();
		const input = { message: "paid Big Supplier", receipt: receipt({ hash: "h-rej", supplier: "Big Supplier", amount: "9000" }) };
		const first = await recordExpense(door, ctx, input);
		expect(first.status).toBe("waits_for_approval");
		if (first.status !== "waits_for_approval") return;
		adapter.seedApproval({
			id: first.approvalId,
			companyId: ctx.companyId,
			reviewer: "owner",
			summary: "big expense",
			status: "rejected",
			expiresAt: new Date(Date.now() + 3600_000).toISOString(),
			decision: "reject",
		});
		const after = await recordExpenseApproved(door, ctx, input, first.approvalId, "reject");
		expect(after.status).toBe("rejected");
		expect(adapter.getEntries(ctx)).toHaveLength(0);
	});

	it("stops cleanly on expiry: nothing is posted", async () => {
		const { adapter, door } = fresh();
		const input = { message: "paid Big Supplier", receipt: receipt({ hash: "h-exp", supplier: "Big Supplier", amount: "9000" }) };
		const first = await recordExpense(door, ctx, input);
		expect(first.status).toBe("waits_for_approval");
		if (first.status !== "waits_for_approval") return;
		const after = await recordExpenseApproved(door, ctx, input, first.approvalId, "expired");
		expect(after.status).toBe("expired");
		expect(adapter.getEntries(ctx)).toHaveLength(0);
	});
});
