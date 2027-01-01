// Approval flow: signed, expiring link for a named reviewer.
// The worker saves the approval as waiting, sends the link, sleeps (no code running),
// then continues on approve, stops cleanly on reject, and records expiry.

export type ApprovalStatus = "pending" | "approved" | "rejected" | "expired";

export type Approval = {
	id: string;
	reviewer: string;
	reviewerEmail?: string;
	summary: string;
	status: ApprovalStatus;
	link: string;
	expiresAt: number;
	createdAt: number;
	decidedAt?: number;
	decision?: string;
	// Added in step 18: the link names the company, the conversation and the task waiting on it.
	companyId?: string;
	conversationId?: string;
	taskId?: string;
};

export type ApprovalLinkOptions = {
	id?: string;
	reviewerEmail?: string;
	companyId?: string;
	conversationId?: string;
	taskId?: string;
	baseUrl?: string;
};

// Simple deterministic signature over the link payload (demo-grade hash).
// Production would use HMAC-SHA256 with the same signature check.
function sign(payload: string, secret: string): string {
	let h1 = 0xdeadbeef;
	let h2 = 0x41c6ce57;
	const combined = payload + "|" + secret;
	for (let i = 0; i < combined.length; i++) {
		const ch = combined.charCodeAt(i);
		h1 = Math.imul(h1 ^ ch, 2654435761);
		h2 = Math.imul(h2 ^ ch, 1597334677);
	}
	h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
	h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
	return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export function approvalPayload(id: string, companyId: string, conversationId: string, reviewer: string, expiresAt: number): string {
	return `${id}:${companyId}:${conversationId}:${reviewer}:${expiresAt}`;
}

export function createApprovalLink(
	reviewer: string,
	summary: string,
	expiryHours: number,
	secret: string,
	opts: ApprovalLinkOptions = {},
): Approval {
	const id = opts.id ?? crypto.randomUUID();
	const createdAt = Date.now();
	const expiresAt = createdAt + expiryHours * 60 * 60 * 1000;
	const companyId = opts.companyId ?? "";
	const reviewerEmail = opts.reviewerEmail?.trim() || undefined;
	const conversationId = opts.conversationId ?? "";
	const baseUrl = opts.baseUrl ?? "http://localhost:8787";
	const sig = sign(approvalPayload(id, companyId, conversationId, reviewer, expiresAt), secret);
	const q = new URLSearchParams({
		id,
		company: companyId,
		conv: conversationId,
		reviewer,
		exp: String(expiresAt),
		sig,
	});
	const link = `${baseUrl}/approve?${q.toString()}`;
	return {
		id,
		reviewer,
		...(reviewerEmail ? { reviewerEmail } : {}),
		summary,
		status: "pending",
		link,
		expiresAt,
		createdAt,
		companyId,
		conversationId,
		taskId: opts.taskId,
	};
}

export type VerifyInput = {
	id: string;
	companyId: string;
	conversationId: string;
	reviewer: string;
	exp: string;
	sig: string;
};

export function verifyApprovalLink(input: VerifyInput, secret: string, now = Date.now()): { valid: boolean; reason: "ok" | "missing_fields" | "bad_signature" | "expired" } {
	if (!input.id || !input.reviewer || !input.exp || !input.sig) {
		return { valid: false, reason: "missing_fields" };
	}
	const expiresAt = Number(input.exp);
	if (!Number.isFinite(expiresAt)) return { valid: false, reason: "bad_signature" };
	const expected = sign(approvalPayload(input.id, input.companyId, input.conversationId, input.reviewer, expiresAt), secret);
	if (expected !== input.sig) return { valid: false, reason: "bad_signature" };
	if (now > expiresAt) return { valid: false, reason: "expired" };
	return { valid: true, reason: "ok" };
}

export function decideApproval(approval: Approval, decision: "approve" | "reject", note?: string): Approval {
	if (approval.status !== "pending") {
		throw new Error(`Approval already ${approval.status}`);
	}
	if (Date.now() > approval.expiresAt) {
		approval.status = "expired";
		throw new Error("Approval expired");
	}
	approval.status = decision === "approve" ? "approved" : "rejected";
	approval.decidedAt = Date.now();
	approval.decision = note ?? decision;
	return approval;
}

export function isExpired(approval: Approval): boolean {
	return Date.now() > approval.expiresAt;
}
