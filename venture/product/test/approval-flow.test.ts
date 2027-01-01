import { describe, it, expect } from "vitest";
import { ApprovalCoordinator, type ApprovalStorage } from "../src/approval-store";
import { createApprovalLink, verifyApprovalLink } from "../src/dsor/approval";
import type { Approval } from "../src/dsor/approval";
import { MemoryRecordStore } from "../src/record-store";
import { makeApprovalCoordinator } from "../src/worker-core";
import type { Mailer, MailMessage } from "../src/mail";

class MapStorage implements ApprovalStorage {
	map = new Map<string, unknown>();
	async get<T>(key: string): Promise<T | undefined> {
		return this.map.get(key) as T | undefined;
	}
	async put<T>(key: string, value: T): Promise<void> {
		this.map.set(key, value);
	}
}

function setup(options?: { expiryHours?: number; now?: number }) {
	const storage = new MapStorage();
	const sent: string[] = [];
	const delivered: { id: string; decision?: string; note?: string }[] = [];
	let savedBeforeSend = false;
	const coord = new ApprovalCoordinator(storage, "secret", {
		onLink: (approval) => {
			// When the link goes out, the approval must already be stored as waiting.
			savedBeforeSend = storage.map.get(`approval:${approval.id}`) !== undefined;
			sent.push(approval.id);
		},
		onDecided: (approval, decision, note) => {
			delivered.push({ id: approval.id, decision, note });
		},
	});
	return { storage, sent, delivered, coord, savedBeforeSend: () => savedBeforeSend };
}

async function request(coord: ApprovalCoordinator, expiryHours = 24) {
	return coord.request({
		reviewer: "accountant",
		summary: "Expense 9000 PKR at Big Supplier",
		expiryHours,
		companyId: "company-a",
		conversationId: "conv-1",
		taskId: "task-1",
	});
}

describe("approval flow", () => {
	it("saves the approval as waiting before it sends the link", async () => {
		const { coord, sent, storage, savedBeforeSend } = setup();
		const approval = await request(coord);
		expect(sent).toEqual([approval.id]);
		expect(savedBeforeSend()).toBe(true);
		const stored = await storage.get<Approval>(`approval:${approval.id}`);
		expect(stored?.status).toBe("pending");
		expect(stored?.companyId).toBe("company-a");
	});

	it("approve continues the worker exactly once", async () => {
		const { coord, delivered } = setup();
		const approval = await request(coord);
		const r = await coord.decide(approval.id, "approve", "ok");
		expect(r.outcome).toBe("approved");
		expect(delivered).toHaveLength(1);
		expect(delivered[0]).toEqual({ id: approval.id, decision: "approve", note: "ok" });
	});

	it("reject stops cleanly and does not post anything", async () => {
		const { coord, delivered } = setup();
		const approval = await request(coord);
		const r = await coord.decide(approval.id, "reject", "not ready");
		expect(r.outcome).toBe("rejected");
		expect(delivered[0]?.decision).toBe("reject");
		expect((await coord.get(approval.id))?.status).toBe("rejected");
	});

	it("a second click gets already_decided and does not wake the worker twice", async () => {
		const { coord, delivered } = setup();
		const approval = await request(coord);
		await coord.decide(approval.id, "approve");
		const second = await coord.decide(approval.id, "reject");
		expect(second.outcome).toBe("already_decided");
		expect(delivered).toHaveLength(1);
	});

	it("a deadline passed records expiry and wakes nobody", async () => {
		const { coord, delivered } = setup();
		const approval = await request(coord);
		const r = await coord.decide(approval.id, "approve", undefined, approval.expiresAt + 1);
		expect(r.outcome).toBe("expired");
		expect(delivered).toHaveLength(1);
		expect(delivered[0]?.decision).toBeUndefined();
		expect((await coord.get(approval.id))?.status).toBe("expired");
		const after = await coord.decide(approval.id, "approve");
		expect(after.outcome).toBe("already_decided");
	});

	it("unknown approval is not found", async () => {
		const { coord } = setup();
		expect((await coord.decide("nope", "approve")).outcome).toBe("not_found");
	});

	it("emails the signed link to the reviewer after saving the approval as waiting", async () => {
		const records = new MemoryRecordStore();
		const storage = new MapStorage();
		const sent: MailMessage[] = [];
		const mailer: Mailer = {
			async send(message) {
				// The approval row must already exist when the email goes out.
				expect(records.approvals).toHaveLength(1);
				sent.push(message);
				return { sent: true, id: "email-1" };
			},
		};
		const coord = makeApprovalCoordinator({
			storage,
			secret: "secret",
			records,
			mailer,
			signal: async () => {},
		});
		const approval = await coord.request({
			reviewer: "accountant",
			reviewerEmail: "reviewer@example.com",
			summary: "Expense 9000 PKR at Big Supplier",
			expiryHours: 24,
			companyId: "company-a",
			conversationId: "conv-1",
		});
		expect(sent).toHaveLength(1);
		expect(sent[0]!.to).toBe("reviewer@example.com");
		expect(sent[0]!.text).toContain(approval.link);
		expect(records.approvals[0]!.reviewerEmail).toBe("reviewer@example.com");
		const audit = records.audit.find((a) => a.action === "approval.email") as any;
		expect(audit.decision.sent).toBe(true);
	});

	it("keeps the approval waiting when the email send fails", async () => {
		const records = new MemoryRecordStore();
		const storage = new MapStorage();
		const mailer: Mailer = {
			async send() {
				throw new Error("mail server down");
			},
		};
		const coord = makeApprovalCoordinator({ storage, secret: "secret", records, mailer, signal: async () => {} });
		const approval = await coord.request({
			reviewer: "accountant",
			reviewerEmail: "reviewer@example.com",
			summary: "Expense 9000 PKR at Big Supplier",
			expiryHours: 24,
			companyId: "company-a",
			conversationId: "conv-1",
		});
		expect((await storage.get<Approval>(`approval:${approval.id}`))?.status).toBe("pending");
		const audit = records.audit.find((a) => a.action === "approval.email") as any;
		expect(audit.decision.sent).toBe(false);
	});
});

describe("signed expiring link", () => {
	const secret = "secret";

	it("accepts a valid link", () => {
		const a = createApprovalLink("accountant", "Close month", 24, secret, { companyId: "company-a", conversationId: "conv-1" });
		const q = new URL(a.link).searchParams;
		const check = verifyApprovalLink(
			{
				id: q.get("id")!,
				companyId: q.get("company")!,
				conversationId: q.get("conv")!,
				reviewer: q.get("reviewer")!,
				exp: q.get("exp")!,
				sig: q.get("sig")!,
			},
			secret,
		);
		expect(check).toEqual({ valid: true, reason: "ok" });
	});

	it("refuses a tampered reviewer or signature", () => {
		const a = createApprovalLink("accountant", "Close month", 24, secret, { companyId: "company-a", conversationId: "conv-1" });
		const q = new URL(a.link).searchParams;
		const check = verifyApprovalLink(
			{
				id: q.get("id")!,
				companyId: q.get("company")!,
				conversationId: q.get("conv")!,
				reviewer: "somebody-else",
				exp: q.get("exp")!,
				sig: q.get("sig")!,
			},
			secret,
		);
		expect(check).toEqual({ valid: false, reason: "bad_signature" });
	});

	it("refuses an expired link", () => {
		const a = createApprovalLink("accountant", "Close month", 24, secret, { companyId: "company-a", conversationId: "conv-1" });
		const q = new URL(a.link).searchParams;
		const check = verifyApprovalLink(
			{
				id: q.get("id")!,
				companyId: q.get("company")!,
				conversationId: q.get("conv")!,
				reviewer: q.get("reviewer")!,
				exp: q.get("exp")!,
				sig: q.get("sig")!,
			},
			secret,
			Number(q.get("exp")) + 1,
		);
		expect(check).toEqual({ valid: false, reason: "expired" });
	});

	it("gives every approval a UUID and a unique link", () => {
		const a = createApprovalLink("accountant", "Close month", 24, secret);
		const b = createApprovalLink("accountant", "Close month", 24, secret);
		expect(a.id).not.toBe(b.id);
		expect(a.id).toMatch(/^[0-9a-f-]{36}$/);
	});
});
