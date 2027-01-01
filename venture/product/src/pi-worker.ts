import { DurableObject } from "cloudflare:workers";
import { PiHarness } from "agents/harness/pi";
import { Lifecycle } from "agents/lifecycle";
import { Harness } from "@earendil-works/pi-durable";
import { createModels } from "@earendil-works/pi-ai/models";
import { createAI } from "agents/models/pi-ai";
import { GovernedDoor } from "./dsor/door";
import { FakeAdapter } from "./dsor/fake";
import { NativeNeonAdapter } from "./dsor/native-neon";
import type { LedgerPort, TenantContext } from "./dsor/port";
import { createRecordStore, normalizeDatabaseUrl, type RecordStore } from "./record-store";
import type { ApprovalStorage } from "./approval-store";
import type { Approval } from "./dsor/approval";
import { makeVisionReader, type ReceiptReader } from "./receipt";
import { makeMailerFromEnv } from "./mail";
import {
	APPROVAL_SECRET_DEFAULT,
	ApprovalDecision,
	buildLedgerRegistry,
	makeApprovalCoordinator,
	type WorkerRuntime,
} from "./worker-core";

export { ApprovalDecision };

export class PiWorker extends DurableObject<Env> {
	ai = createAI({ binding: this.env.AI });
	models = createModels();

	private adapterInstance?: LedgerPort;
	private recordStoreInstance?: RecordStore;
	private doorInstance?: GovernedDoor;
	private coordinatorInstance?: ReturnType<typeof makeApprovalCoordinator>;
	private readerInstance?: ReceiptReader;
	private tenantCache?: TenantContext & { conversationId: string };

	registry = buildLedgerRegistry(this.runtime());

	harness = new PiHarness({
		harness: ({ storage, context, instrument }) => {
			this.models.setProvider(this.ai.provider);
			return Harness.open(storage, instrument({ models: this.models, registry: this.registry }), context);
		},
		defaults: { model: this.ai("@cf/meta/llama-4-scout-17b-16e-instruct"), thinkingLevel: "low" },
	});

	lifecycle = Lifecycle.install(this).use(this.harness);

	// ---- Wiring ----

	private secret(): string {
		return (this.env as { APPROVAL_SECRET?: string }).APPROVAL_SECRET || APPROVAL_SECRET_DEFAULT;
	}

	private records(): RecordStore {
		if (!this.recordStoreInstance) this.recordStoreInstance = createRecordStore(this.env as { DATABASE_URL?: string });
		return this.recordStoreInstance;
	}

	private adapter(): LedgerPort {
		if (!this.adapterInstance) {
			const url = normalizeDatabaseUrl(this.env.DATABASE_URL);
			this.adapterInstance = url ? new NativeNeonAdapter(url) : new FakeAdapter();
		}
		return this.adapterInstance;
	}

	private door(): GovernedDoor {
		if (!this.doorInstance) {
		this.doorInstance = new GovernedDoor(this.adapter(), {
				audit: async (row) => {
					await this.records().addAudit({ companyId: row.companyId, action: row.action, decision: row.decision });
				},
			});
		}
		return this.doorInstance;
	}

	private approvalStorage(): ApprovalStorage {
		// Durable Object storage keeps the approval across hibernation and eviction.
		const storage = this.ctx.storage as unknown as {
			get: <T>(key: string) => Promise<T | undefined>;
			put: <T>(key: string, value: T) => Promise<void>;
		};
		return { get: (key) => storage.get(key), put: (key, value) => storage.put(key, value) };
	}

	private reader(): ReceiptReader {
		if (!this.readerInstance) this.readerInstance = makeVisionReader(this.env.AI);
		return this.readerInstance;
	}

	private coordinator(): ReturnType<typeof makeApprovalCoordinator> {
		if (this.coordinatorInstance) return this.coordinatorInstance;
		this.coordinatorInstance = makeApprovalCoordinator({
			storage: this.approvalStorage(),
			secret: this.secret(),
			records: this.records(),
			signal: async (taskId, approvalId, value) => {
				await this.harness.signal(taskId as never, ApprovalDecision as never, approvalId, value as never);
			},
			onLinkLog: (approval) => console.log(`[approval] waiting for ${approval.reviewer}: ${approval.link}`),
			mailer: makeMailerFromEnv(this.env as { RESEND_API_KEY?: string; APPROVAL_EMAIL_FROM?: string }),
			defaultReviewerEmail: (this.env as { APPROVAL_REVIEWER_EMAIL?: string }).APPROVAL_REVIEWER_EMAIL,
		});
		return this.coordinatorInstance;
	}

	private async tenant(): Promise<TenantContext & { conversationId: string }> {
		if (this.tenantCache) return this.tenantCache;
		const stored = (await this.ctx.storage.get("tenant")) as (TenantContext & { conversationId: string }) | undefined;
		this.tenantCache = stored ?? {
			companyId: "shop-a",
			userId: "test-user",
			role: "owner",
			conversationId: "default",
		};
		return this.tenantCache;
	}

	private runtime(): WorkerRuntime {
		return {
			door: () => this.door(),
			records: this.records(),
			tenant: () => this.tenantCache ?? { companyId: "shop-a", userId: "test-user", role: "owner", conversationId: "default" },
			coordinator: () => this.coordinator(),
			reader: this.reader(),
			putReceipt: async (key, bytes, mimeType) => {
				const bucket = (this.env as { RECEIPTS?: R2Bucket }).RECEIPTS;
				if (bucket) await bucket.put(key, bytes, { httpMetadata: { contentType: mimeType } });
			},
			baseUrl: "http://localhost:8787",
			secret: this.secret(),
			defaultReviewerEmail: (this.env as { APPROVAL_REVIEWER_EMAIL?: string }).APPROVAL_REVIEWER_EMAIL,
		};
	}

	// ---- RPC API ----

	async ask(prompt: string, companyId = "shop-a", conversationId = "default", userId = "test-user", role = "owner"): Promise<string> {
		const tenant = { companyId, conversationId, userId, role };
		this.tenantCache = tenant;
		await this.ctx.storage.put("tenant", tenant);

		const assignmentId = await this.record("createAssignment", (s) =>
			s.createAssignment({ companyId, conversationId, assignedTo: "worker" }),
		);
		const stepId = assignmentId
			? await this.record("addStep", (s) => s.addStep({ companyId, assignmentId, stepName: "prompt", status: "running" }))
			: undefined;

		const r = await this.harness.prompt(prompt);
		const text = r.text ?? "";

		if (stepId) {
			await this.record("completeStep", (s) =>
				s.completeStep({ companyId, id: stepId, status: "completed", result: { text: text.slice(0, 500) } }),
			);
		}
		if (assignmentId) {
			await this.record("addOutcome", (s) =>
				s.addOutcome({ companyId, stepId, outcome: text.slice(0, 4000), evidence: { prompt } }),
			);
			await this.record("completeAssignment", (s) => s.completeAssignment({ companyId, id: assignmentId, status: "done" }));
		}
		await this.record("addAudit", (s) => s.addAudit({ companyId, action: "prompt", decision: { allowed: true, conversationId, stepId } }));
		return text;
	}

	async startApproval(input: {
		reviewer: string;
		reviewerEmail?: string;
		summary: string;
		expiryHours: number;
		companyId?: string;
		conversationId?: string;
		baseUrl?: string;
		taskId?: string;
	}): Promise<Approval> {
		const t = await this.tenant();
		return this.coordinator().request({
			reviewer: input.reviewer,
			reviewerEmail: input.reviewerEmail ?? (this.env as { APPROVAL_REVIEWER_EMAIL?: string }).APPROVAL_REVIEWER_EMAIL,
			summary: input.summary,
			expiryHours: input.expiryHours,
			companyId: input.companyId ?? t.companyId,
			conversationId: input.conversationId ?? t.conversationId,
			taskId: input.taskId,
			baseUrl: input.baseUrl ?? "http://localhost:8787",
		});
	}

	async decideApproval(approvalId: string, decision: "approve" | "reject", note?: string): Promise<string> {
		const result = await this.coordinator().decide(approvalId, decision, note);
		return result.outcome;
	}

	async approvalState(approvalId: string): Promise<Approval | null> {
		return (await this.coordinator().get(approvalId)) ?? null;
	}

	private async record<T>(label: string, fn: (store: RecordStore) => Promise<T>): Promise<T | undefined> {
		try {
			return await fn(this.records());
		} catch (error) {
			console.warn(`record store (${label}) failed:`, error);
			return undefined;
		}
	}
}
