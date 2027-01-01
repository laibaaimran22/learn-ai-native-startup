// Hard tests for the Pi worker from recorded model answers (faux provider, no key).
// Covers: tool use, refusal, record_expense, approval park (approve / reject),
// crash after posting never posts twice, two messages at once handled in order, no records -> zero.
import { describe, it, expect } from "vitest";
import answers from "./fixtures/recorded-model-answers.json";
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { Harness, MemoryStorage } from "@earendil-works/pi-durable";
import { createModels } from "@earendil-works/pi-ai/models";
import { fauxAssistantMessage, fauxProvider, fauxText, fauxToolCall } from "@earendil-works/pi-ai";
import { FakeAdapter } from "../src/dsor/fake";
import { GovernedDoor } from "../src/dsor/door";
import { MemoryRecordStore } from "../src/record-store";
import { ApprovalCoordinator, type ApprovalStorage } from "../src/approval-store";
import { ApprovalDecision, buildLedgerRegistry, makeApprovalCoordinator, type WorkerRuntime } from "../src/worker-core";
import type { ApprovalRecord, JournalEntry, TenantContext } from "../src/dsor/port";

type Turn = { text?: string; toolCalls?: { name: string; args: unknown }[] };
const fixture = answers as unknown as Record<string, Turn[]>;
const context = BACKGROUND_CONTEXT;

function script(turns: Turn[]) {
	return turns.map((t) =>
		fauxAssistantMessage(
			[...(t.toolCalls ?? []).map((c) => fauxToolCall(c.name, c.args as any)), ...(t.text ? [fauxText(t.text)] : [])],
			t.toolCalls && t.toolCalls.length > 0 ? { stopReason: "toolUse" } : undefined,
		),
	);
}

// Test port: ledger in memory, approvals read from the worker record store (same table the
// real Neon adapter reads: the approvals table).
class TestAdapter extends FakeAdapter {
	crashAfterNextPost = false;
	constructor(private records: MemoryRecordStore) {
		super();
	}
	override async postEntries(ctx: TenantContext, entries: JournalEntry[], idempotencyKey: string, approvalId?: string) {
		const result = await super.postEntries(ctx, entries, idempotencyKey, approvalId);
		if (this.crashAfterNextPost) {
			this.crashAfterNextPost = false;
			throw new Error("process died after writing the entry");
		}
		return result;
	}
	override async getApproval(ctx: TenantContext, approvalId: string): Promise<ApprovalRecord | null> {
		const a = this.records.approvals.find((x) => x.id === approvalId && x.companyId === ctx.companyId);
		if (!a) return null;
		return { id: a.id, companyId: a.companyId, reviewer: a.reviewer, summary: a.summary, status: a.status as ApprovalRecord["status"], expiresAt: a.expiresAt, decision: a.decision };
	}
	postedEntries(): JournalEntry[] {
		return this.getEntries(tenant);
	}
}

const tenant: TenantContext & { conversationId: string } = {
	companyId: "company-a",
	userId: "user-owner",
	role: "owner",
	conversationId: "conv-1",
};

function memoryStorage(): ApprovalStorage & { map: Map<string, any> } {
	const map = new Map<string, any>();
	return {
		map,
		async get<T>(key: string) {
			return map.get(key) as T | undefined;
		},
		async put<T>(key: string, value: T) {
			map.set(key, value);
		},
	};
}

function baseFixture() {
	const records = new MemoryRecordStore();
	const adapter = new TestAdapter(records);
	adapter.seed(tenant, {
		member: { role: "owner" },
		transactions: [
			{ id: "tx-1", date: "2026-11-03", description: "Metro Flour supplies", amount: { amount: "3000", currency: "PKR" }, category: "supplies" },
			{ id: "tx-2", date: "2026-11-08", description: "Metro Flour supplies", amount: { amount: "3000", currency: "PKR" }, category: "supplies" },
			{ id: "tx-3", date: "2026-11-13", description: "Metro Flour supplies", amount: { amount: "3000", currency: "PKR" }, category: "supplies" },
			{ id: "tx-4", date: "2026-11-18", description: "Metro Flour supplies", amount: { amount: "3000", currency: "PKR" }, category: "supplies" },
		],
	});
	return { records, adapter };
}

async function openWorker(options: { adapter: TestAdapter; records: MemoryRecordStore; storage?: MemoryStorage }) {
	const storage = options.storage ?? new MemoryStorage();
	const approvalStore = memoryStorage();
	const faux = fauxProvider({});
	const models = createModels();
	models.setProvider(faux.provider);
	const tenantRef = { ...tenant };
	const harnessRef: { current?: Harness } = {};
	const coordinator: ApprovalCoordinator = makeApprovalCoordinator({
		storage: approvalStore,
		secret: "approval-secret",
		records: options.records,
		signal: async (taskId, approvalId, value) => {
			await harnessRef.current!.signal(taskId as never, ApprovalDecision as never, approvalId, value as never, context);
		},
	});
	const door = new GovernedDoor(options.adapter);
	const runtime: WorkerRuntime = {
		door: () => door,
		records: options.records,
		tenant: () => tenantRef,
		coordinator: () => coordinator,
		baseUrl: "http://localhost:8787",
		secret: "approval-secret",
	};
	const registry = buildLedgerRegistry(runtime);
	const harness = await Harness.open(storage, { models, registry }, context);
	harnessRef.current = harness;
	const model = faux.getModel();
	const root = await harness.root(context, { agent: { model: { provider: model.provider, modelId: model.id } } });
	return { harness, root, faux, coordinator, approvalStore, door, storage };
}

async function ask(worker: Awaited<ReturnType<typeof openWorker>>, turns: Turn[], content: string) {
	worker.faux.appendResponses(script(turns));
	const submission = await worker.root.submit({ type: "input", content }, context);
	const settled = await submission.wait(context);
	expect(settled.status).toBe("done");
	return { settled, answer: await answerText(worker, settled) };
}

async function answerText(worker: Awaited<ReturnType<typeof openWorker>>, settled: any): Promise<string> {
	const view = await worker.root.context(context);
	const entry = view.entries.find((e) => e.id === settled.answer);
	const messages = entry?.model ?? [];
	const texts: string[] = [];
	for (const m of messages) {
		const content = (m as any).content;
		if (Array.isArray(content)) {
			for (const b of content) if (b.type === "text") texts.push(b.text);
		} else if (typeof content === "string") texts.push(content);
	}
	return texts.join("\n");
}

describe("Pi worker from recorded model answers", () => {
	it("answers the supplies question by calling get_supplies_spend through the door", async () => {
		const { adapter, records } = baseFixture();
		const worker = await openWorker({ adapter, records });
		try {
			const { answer } = await ask(worker, fixture.supplies_spend!, "What is shop-a's supplies spend for 2026-11?");
			expect(answer).toContain("12000");
			// Decision recorded by the door (allowed) for the read.
			expect(worker.door.getDecisions().some((d) => d.action === "listTransactions" && d.allowed)).toBe(true);
		} finally {
			await worker.harness.close(context);
		}
	});

	it("refuses an out-of-scope question and calls no tool", async () => {
		const { adapter, records } = baseFixture();
		const worker = await openWorker({ adapter, records });
		try {
			const { answer } = await ask(worker, fixture.out_of_scope!, "What is the weather today?");
			expect(answer).toContain("bookkeeping");
			expect(worker.door.getDecisions()).toHaveLength(0);
			expect(adapter.postedEntries()).toHaveLength(0);
			expect(worker.faux.state.callCount).toBe(1);
		} finally {
			await worker.harness.close(context);
		}
	});

	it("returns zero when there are no records", async () => {
		const { adapter, records } = baseFixture();
		const worker = await openWorker({ adapter, records });
		try {
			const { answer } = await ask(worker, fixture.no_records!, "What is the total for 2026-09?");
			expect(answer).toContain("0 PKR");
			const view = await worker.root.context(context);
			const toolResult = view.entries.find((e) => e.model?.some((m: any) => m.role === "toolResult"));
			const message = toolResult?.model?.find((m: any) => m.role === "toolResult") as any;
			const payload = JSON.parse(message.content[0].text);
			expect(payload.count).toBe(0);
			expect(payload.total).toBe("0");
		} finally {
			await worker.harness.close(context);
		}
	});

	it("records an expense through the door with receipt evidence", async () => {
		const { adapter, records } = baseFixture();
		const worker = await openWorker({ adapter, records });
		try {
			const { answer } = await ask(worker, fixture.record_expense_ok!, "paid Metro Flour 4250 with receipt");
			expect(answer).toContain("Recorded");
			expect(adapter.postedEntries()).toHaveLength(1);
			const doc = await adapter.findDocumentByHash(tenant, "rec-h-1");
			expect(doc?.key).toBe("company:company-a/receipts/rec-h-1");
		} finally {
			await worker.harness.close(context);
		}
	});

	it("parks over 5000 PKR and posts only after the reviewer approves", async () => {
		const { adapter, records } = baseFixture();
		const worker = await openWorker({ adapter, records });
		try {
			worker.faux.appendResponses(script(fixture.record_expense_approve!));
			const submission = await worker.root.submit({ type: "input", content: "paid Big Supplier 9000 with receipt" }, context);

			// Wait until the approval is saved as waiting in durable storage.
			let approval: any;
			for (let i = 0; i < 200 && !approval; i++) {
				await new Promise((r) => setTimeout(r, 20));
				approval = [...worker.approvalStore.map.values()].find((a) => a.summary.includes("Big Supplier"));
			}
			expect(approval).toBeDefined();
			expect(approval.status).toBe("pending");
			expect(approval.taskId).toBeTruthy();
			// Nothing posted while waiting.
			expect(adapter.postedEntries()).toHaveLength(0);

			// Reviewer approves via the signed link -> object decides -> worker wakes.
			const decided = await worker.coordinator.decide(approval.id, "approve", "ok");
			expect(decided.outcome).toBe("approved");

			const settled = await submission.wait(context);
			expect(settled.status).toBe("done");
			expect(await answerText(worker, settled)).toContain("approved");
			expect(adapter.postedEntries()).toHaveLength(1);
			expect(adapter.postedEntries()[0]!.accounts[0]!.debit?.amount).toBe("9000");
		} finally {
			await worker.harness.close(context);
		}
	});

	it("stops cleanly on reject: nothing is posted", async () => {
		const { adapter, records } = baseFixture();
		const worker = await openWorker({ adapter, records });
		try {
			worker.faux.appendResponses(script(fixture.record_expense_reject!));
			const submission = await worker.root.submit({ type: "input", content: "paid Big Supplier 9500 with receipt" }, context);

			let approval: any;
			for (let i = 0; i < 200 && !approval; i++) {
				await new Promise((r) => setTimeout(r, 20));
				approval = [...worker.approvalStore.map.values()].find((a) => a.summary.includes("Big Supplier"));
			}
			expect(approval).toBeDefined();
			const decided = await worker.coordinator.decide(approval.id, "reject", "not needed");
			expect(decided.outcome).toBe("rejected");

			const settled = await submission.wait(context);
			expect(settled.status).toBe("done");
			expect(await answerText(worker, settled)).toContain("rejected");
			expect(adapter.postedEntries()).toHaveLength(0);
		} finally {
			await worker.harness.close(context);
		}
	});

	it("crash right after post_entries never posts twice (replay on the same durable store)", async () => {
		const { adapter, records } = baseFixture();
		// The port dies AFTER writing the entry, once (a crash between the side effect and its confirmation).
		adapter.crashAfterNextPost = true;

		// Worker 1: tool runs, side effect happens, process "dies" before the result is confirmed.
		const storage = new MemoryStorage();
		const w1 = await openWorker({ adapter, records, storage });
		// No graceful close on worker 1: the process dies right after the side effect.
		await ask(w1, fixture.post_entries_crash!, "post entry k-crash-recorded");
		expect(adapter.postedEntries()).toHaveLength(1);
		expect(w1.door.getDecisions().some((d) => d.action === "postEntries" && d.reason === "allowed")).toBe(true);
		expect(w1.door.getIntents().some((i) => i.action === "postEntries" && i.status === "unknown")).toBe(true);

		// Worker 2: fresh harness over the SAME durable storage (restart). Same recorded tool call and key.
		const w2 = await openWorker({ adapter, records, storage });
		try {
			const { answer } = await ask(w2, fixture.post_entries_replay!, "post entry k-crash-recorded");
			expect(answer).toContain("already posted");
			expect(adapter.postedEntries()).toHaveLength(1);
			const last = w2.door.getDecisions().filter((d) => d.action === "postEntries").pop();
			expect(last?.allowed).toBe(true);
			expect(last?.reason).toContain("already posted");
		} finally {
			await w2.harness.close(context);
		}
	});

	it("two messages at once in one conversation are handled one after the other", async () => {
		const { adapter, records } = baseFixture();
		const worker = await openWorker({ adapter, records });
		try {
			worker.faux.appendResponses(script(fixture.two_messages!));
			const first = await worker.root.submit({ type: "input", content: "first message" }, context);
			const second = await worker.root.submit({ type: "input", content: "second message" }, context);
			const [s1, s2] = await Promise.all([first.wait(context), second.wait(context)]);
			expect(s1.status).toBe("done");
			expect(s2.status).toBe("done");
			const a1 = await answerText(worker, s1);
			const a2 = await answerText(worker, s2);
			expect([a1, a2]).toEqual(["Answer one.", "Answer two."]);
			// Both inputs are in the transcript, in arrival order, neither lost.
			const view = await worker.root.context(context);
			const users = view.entries
				.filter((e) => e.kind === "pi.user")
				.map((e) => {
					const m = e.model?.[0] as any;
					return typeof m?.content === "string" ? m.content : JSON.stringify(m?.content ?? "");
				});
			expect(users.join("|")).toContain("first message");
			expect(users.join("|")).toContain("second message");
			expect(users.join("|").indexOf("first message")).toBeLessThan(users.join("|").indexOf("second message"));
		} finally {
			await worker.harness.close(context);
		}
	});
});
