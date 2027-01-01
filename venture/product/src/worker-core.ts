// Shared worker core: tool registry, approval parking, record_expense orchestration.
// Used by the Durable Object (pi-worker.ts) and by offline tests with recorded model answers.
import { createRegistry, defineSignal } from "@earendil-works/pi-durable";
import { obj, opt, str } from "@earendil-works/pi-schema";
import { tools, toolParameters } from "./tools";
import type { GovernedDoor } from "./dsor/door";
import type { TenantContext } from "./dsor/port";
import type { RecordStore } from "./record-store";
import { ApprovalCoordinator, type ApprovalStorage } from "./approval-store";
import type { Approval } from "./dsor/approval";
import { sendApprovalEmail, type Mailer } from "./mail";
import type { ReceiptReader } from "./receipt";
import { recordExpense, recordExpenseApproved, type RecordExpenseInput } from "./record-expense";
import { INSTRUCTIONS, INSTRUCTIONS_VERSION } from "./instructions";

export const ApprovalDecision = defineSignal({
	name: "ledger.approval-decision",
	version: 1,
	schema: obj({ approvalId: str(), decision: str(), note: opt(str()) }),
});

export const APPROVAL_SECRET_DEFAULT = "approval-secret";

export type WorkerRuntime = {
	door: () => GovernedDoor;
	records: RecordStore;
	tenant: () => TenantContext & { conversationId: string };
	coordinator: () => ApprovalCoordinator;
	reader?: ReceiptReader;
	putReceipt?: (key: string, bytes: Uint8Array, mimeType: string) => Promise<void>;
	baseUrl: string;
	secret: string;
	defaultReviewerEmail?: string;
};

// Builds the approval coordinator with the safe order: save waiting -> send link ->
// save answer in one write -> update the worker record -> wake the worker.
export function makeApprovalCoordinator(opts: {
	storage: ApprovalStorage;
	secret: string;
	records: RecordStore;
	signal: (taskId: string, approvalId: string, value: { approvalId: string; decision: string; note?: string }) => Promise<void>;
	onLinkLog?: (approval: Approval) => void;
	mailer?: Mailer | null;
	defaultReviewerEmail?: string;
}): ApprovalCoordinator {
	return new ApprovalCoordinator(opts.storage, opts.secret, {
		onLink: async (approval) => {
			opts.onLinkLog?.(approval);
			try {
				await opts.records.saveApproval({
					companyId: approval.companyId || "unknown",
					id: approval.id,
					reviewer: approval.reviewer,
					...(approval.reviewerEmail ? { reviewerEmail: approval.reviewerEmail } : {}),
					summary: approval.summary,
					status: approval.status,
					link: approval.link,
					expiresAt: new Date(approval.expiresAt).toISOString(),
				});
			} catch (error) {
				console.warn("record store (saveApproval) failed:", error);
			}
			// Send the signed link to the named reviewer by email. A mail failure never
			// changes the approval: it stays waiting and the link is still logged and stored.
			const to = approval.reviewerEmail ?? opts.defaultReviewerEmail;
			try {
				const result = await sendApprovalEmail(opts.mailer ?? null, approval, to);
				if (!result.sent && result.skipped) {
					console.warn(`[approval] email not sent (${result.skipped}); link: ${approval.link}`);
				}
				try {
					await opts.records.addAudit({
						companyId: approval.companyId || "unknown",
						action: "approval.email",
						decision: { approvalId: approval.id, to: to ?? null, sent: result.sent, ...(result.id ? { id: result.id } : {}), ...(result.skipped ? { skipped: result.skipped } : {}) },
					});
				} catch (error) {
					console.warn("record store (approval.email audit) failed:", error);
				}
			} catch (error) {
				console.warn("[approval] email send failed:", error);
				try {
					await opts.records.addAudit({
						companyId: approval.companyId || "unknown",
						action: "approval.email",
						decision: { approvalId: approval.id, to: to ?? null, sent: false, error: String(error) },
					});
				} catch {
					// The approval still waits; the link is logged and stored.
				}
			}
		},
		onDecided: async (approval) => {
			try {
				await opts.records.decideApproval({
					companyId: approval.companyId || "unknown",
					id: approval.id,
					status: approval.status,
					decision: approval.decision ?? approval.status,
					decidedAt: new Date(approval.decidedAt ?? Date.now()).toISOString(),
				});
			} catch (error) {
				console.warn("record store (decideApproval) failed:", error);
			}
			// Only a real answer (approve/reject) wakes the parked tool. Expiry wakes it by deadline.
			if (approval.taskId && (approval.status === "approved" || approval.status === "rejected")) {
				await opts.signal(approval.taskId, approval.id, {
					approvalId: approval.id,
					decision: approval.status === "approved" ? "approve" : "reject",
					...(approval.decision && approval.decision !== approval.status ? { note: approval.decision } : {}),
				});
			}
		},
	});
}

export function buildLedgerRegistry(runtime: WorkerRuntime) {
	const registry = createRegistry();
	registry.install({
		name: `ledger-desk-${INSTRUCTIONS_VERSION}`,
		sections: [{ key: "preamble", render: () => INSTRUCTIONS, tag: false }],
		tools: tools.map((t) => ({
			name: t.name,
			description: t.description,
			parameters: toolParameters(t.name) as any,
			replay: (t.annotation === "read-only" ? "safe" : "unsafe") as "safe" | "unsafe",
			execute: async (args: any, api: any, context: any) => {
				try {
					const parsed: any = t.schema.parse(args ?? {});
					const tenant = runtime.tenant();
					const ctx: TenantContext = { companyId: tenant.companyId, userId: tenant.userId, role: tenant.role };
					if (t.name === "request_approval" && api) {
						return await runRequestApproval(parsed, api, context, runtime, ctx, tenant.conversationId);
					}
					if (t.name === "record_expense" && api) {
						return await runRecordExpense(parsed as RecordExpenseInput, api, context, runtime, ctx, tenant.conversationId);
					}
					if (t.name === "post_entries" && api) {
						// Idempotency key is saved with api.memo() before any outside call.
						parsed.idempotencyKey = await api.memo("post_entries.idempotencyKey", parsed.idempotencyKey, context);
					}
					const result = await t.execute(ctx, runtime.door(), parsed);
					return { output: [{ type: "text", text: JSON.stringify(result) }] };
				} catch (error) {
					return { output: [{ type: "text", text: JSON.stringify({ error: String(error) }) }], isError: true };
				}
			},
		})) as any,
	});
	return registry;
}

function output(value: unknown, isError = false) {
	return { output: [{ type: "text" as const, text: JSON.stringify(value) }], ...(isError ? { isError: true } : {}) };
}

async function runRequestApproval(input: any, api: any, context: any, runtime: WorkerRuntime, ctx: TenantContext, conversationId: string) {
	const approvalId: string = await api.memo("approval.id", crypto.randomUUID(), context);
	const coord = runtime.coordinator();
	const state = await api.readSignal(ApprovalDecision, approvalId, context);
	if (state?.kind === "value") {
		const approved = state.value.decision === "approve";
		return {
			...output(
				{
					approvalId,
					decision: state.value.decision,
					...(state.value.note ? { note: state.value.note } : {}),
				},
				!approved,
			),
		};
	}
	if (state?.kind === "expired") {
		await coord.expire(approvalId);
		return output({ approvalId, status: "expired" });
	}
	let approval = await coord.get(approvalId);
	if (!approval) {
		approval = await coord.request({
			id: approvalId,
			reviewer: input.reviewer,
			reviewerEmail: input.reviewerEmail ?? runtime.defaultReviewerEmail,
			summary: input.summary,
			expiryHours: input.linkExpiryHours,
			companyId: ctx.companyId,
			conversationId,
			taskId: api.taskId,
			baseUrl: runtime.baseUrl,
		});
	}
	return {
		kind: "sleep",
		checkpoint: { approvalId, link: approval.link },
		signals: [ApprovalDecision.key(approvalId)],
		until: approval.expiresAt,
	};
}

async function runRecordExpense(input: RecordExpenseInput, api: any, context: any, runtime: WorkerRuntime, ctx: TenantContext, conversationId: string) {
	const opts = {
		reader: runtime.reader,
		secret: runtime.secret,
		baseUrl: runtime.baseUrl,
		conversationId,
		putReceipt: runtime.putReceipt,
		rememberKey: (key: string) => api.memo("record_expense.idempotencyKey", key, context),
	};
	const first = await recordExpense(runtime.door(), ctx, input, opts);
	if (first.status !== "waits_for_approval") {
		return output(first, first.status === "asks_owner" || first.status === "possible_duplicate");
	}

	// Over 5000 PKR: park on a signed link. The approval id is stable for this tool call.
	const approvalId: string = await api.memo("approval.id", first.approvalId, context);
	const state = await api.readSignal(ApprovalDecision, approvalId, context);
	if (state?.kind === "value") {
		const d = state.value.decision === "approve" ? "approve" : "reject";
		const result = await recordExpenseApproved(runtime.door(), ctx, input, approvalId, d, opts);
		return output(result, d !== "approve" || result.status !== "recorded");
	}
	if (state?.kind === "expired") {
		await runtime.coordinator().expire(approvalId);
		const result = await recordExpenseApproved(runtime.door(), ctx, input, approvalId, "expired", opts);
		return output(result);
	}

	const coord = runtime.coordinator();
	let approval = await coord.get(approvalId);
	if (!approval) {
		approval = await coord.request({
			id: approvalId,
			reviewer: "owner",
			reviewerEmail: runtime.defaultReviewerEmail,
			summary: `Expense at ${input.receipt?.supplier ?? "supplier"} over 5000 PKR needs owner approval`,
			expiryHours: first.expiresInHours,
			companyId: ctx.companyId,
			conversationId,
			taskId: api.taskId,
			baseUrl: runtime.baseUrl,
		});
	}
	return {
		kind: "sleep",
		checkpoint: { approvalId, link: approval.link },
		signals: [ApprovalDecision.key(approvalId)],
		until: approval.expiresAt,
	};
}
