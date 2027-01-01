// Approval coordinator: the four steps in the safe order.
// 1. Save the approval as waiting (pending) in durable storage.
// 2. Send the signed link to the named reviewer. Nothing runs while it waits.
// 3. Save the answer and mark the link used in one write.
// 4. Give the answer to the waiting worker (signal).
import { createApprovalLink, type Approval, type ApprovalLinkOptions } from "./dsor/approval";

export interface ApprovalStorage {
	get<T>(key: string): Promise<T | undefined>;
	put<T>(key: string, value: T): Promise<void>;
}

export type RequestApprovalInput = {
	id?: string;
	reviewer: string;
	reviewerEmail?: string;
	summary: string;
	expiryHours: number;
	companyId: string;
	conversationId: string;
	taskId?: string;
	baseUrl?: string;
};

export type DecideOutcome = "approved" | "rejected" | "expired" | "already_decided" | "not_found";

export type DecideResult = { outcome: DecideOutcome; approval?: Approval };

export type CoordinatorHandlers = {
	// Called after the approval is saved as waiting, to send the link.
	onLink: (approval: Approval) => Promise<void> | void;
	// Called after the answer is saved (or expiry is recorded), to wake the worker.
	onDecided?: (approval: Approval, decision?: "approve" | "reject", note?: string) => Promise<void> | void;
};

const key = (id: string) => `approval:${id}`;

export class ApprovalCoordinator {
	private locks = new Map<string, Promise<unknown>>();

	constructor(
		private storage: ApprovalStorage,
		private secret: string,
		private handlers: CoordinatorHandlers,
	) {}

	get(id: string): Promise<Approval | undefined> {
		return this.storage.get<Approval>(key(id));
	}

	async request(input: RequestApprovalInput): Promise<Approval> {
		const opts: ApprovalLinkOptions = {
			id: input.id,
			reviewerEmail: input.reviewerEmail,
			companyId: input.companyId,
			conversationId: input.conversationId,
			taskId: input.taskId,
			baseUrl: input.baseUrl,
		};
		const approval = createApprovalLink(input.reviewer, input.summary, input.expiryHours, this.secret, opts);
		// Step 1 must happen before step 2, so a fast click always finds the approval.
		await this.storage.put(key(approval.id), approval);
		await this.handlers.onLink(approval);
		return approval;
	}

	decide(id: string, decision: "approve" | "reject", note?: string, now = Date.now()): Promise<DecideResult> {
		return this.withLock(id, async () => {
			const approval = await this.get(id);
			if (!approval) return { outcome: "not_found" };
			if (approval.status !== "pending") return { outcome: "already_decided", approval };
			if (now > approval.expiresAt) {
				approval.status = "expired";
				approval.decidedAt = now;
				await this.storage.put(key(id), approval);
				await this.handlers.onDecided?.(approval);
				return { outcome: "expired", approval };
			}
			approval.status = decision === "approve" ? "approved" : "rejected";
			approval.decidedAt = now;
			approval.decision = note ?? decision;
			// Step 3: one write stores the answer and marks the link as used.
			await this.storage.put(key(id), approval);
			// Step 4: only now give the answer to the worker.
			await this.handlers.onDecided?.(approval, decision, note);
			return { outcome: approval.status as DecideOutcome, approval };
		});
	}

	expire(id: string, now = Date.now()): Promise<DecideResult> {
		return this.withLock(id, async () => {
			const approval = await this.get(id);
			if (!approval) return { outcome: "not_found" };
			if (approval.status === "pending" && now > approval.expiresAt) {
				approval.status = "expired";
				approval.decidedAt = now;
				await this.storage.put(key(id), approval);
				await this.handlers.onDecided?.(approval);
				return { outcome: "expired", approval };
			}
			return { outcome: approval.status as DecideOutcome, approval };
		});
	}

	// Two clicks in the same object must not both decide.
	private withLock<T>(id: string, fn: () => Promise<T>): Promise<T> {
		const previous = this.locks.get(id) ?? Promise.resolve();
		const next = previous.then(fn, fn);
		this.locks.set(
			id,
			next.catch(() => undefined),
		);
		return next;
	}
}
