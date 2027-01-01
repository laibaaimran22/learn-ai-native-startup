// The worker's record in Neon (dev branch): assignments, steps, approvals and outcomes.
// Forced row-level security: each write sets app.company_id inside its own transaction,
// so an adapter can only reach the signed-in company's rows.
import { neon } from "@neondatabase/serverless";

export type RecordStore = {
	createAssignment(input: { companyId: string; conversationId: string; assignedTo: string }): Promise<string>;
	addStep(input: { companyId: string; assignmentId: string; stepName: string; status?: string; result?: unknown }): Promise<string>;
	completeStep(input: { companyId: string; id: string; status: string; result?: unknown }): Promise<void>;
	completeAssignment(input: { companyId: string; id: string; status: string }): Promise<void>;
	saveApproval(input: {
		companyId: string;
		id: string;
		reviewer: string;
		reviewerEmail?: string;
		summary: string;
		status: string;
		link: string;
		expiresAt: string;
	}): Promise<void>;
	decideApproval(input: { companyId: string; id: string; status: string; decision: string; decidedAt: string }): Promise<void>;
	addOutcome(input: { companyId: string; stepId?: string; outcome: string; evidence?: unknown }): Promise<string>;
	addAudit(input: { companyId: string; action: string; decision: unknown }): Promise<string>;
};

export class MemoryRecordStore implements RecordStore {
	assignments: { id: string; companyId: string; conversationId: string; assignedTo: string; status: string }[] = [];
	steps: { id: string; companyId: string; assignmentId: string; stepName: string; status: string; result?: unknown }[] = [];
	approvals: { id: string; companyId: string; reviewer: string; reviewerEmail?: string; summary: string; status: string; link: string; expiresAt: string; decision?: string }[] = [];
	outcomes: { id: string; companyId: string; stepId?: string; outcome: string; evidence?: unknown }[] = [];
	audit: { id: string; companyId: string; action: string; decision: unknown }[] = [];

	async createAssignment(input: { companyId: string; conversationId: string; assignedTo: string }) {
		const id = crypto.randomUUID();
		this.assignments.push({ id, ...input, status: "active" });
		return id;
	}
	async addStep(input: { companyId: string; assignmentId: string; stepName: string; status?: string; result?: unknown }) {
		const id = crypto.randomUUID();
		this.steps.push({ id, companyId: input.companyId, assignmentId: input.assignmentId, stepName: input.stepName, status: input.status ?? "pending", result: input.result });
		return id;
	}
	async completeStep(input: { companyId: string; id: string; status: string; result?: unknown }) {
		const s = this.steps.find((x) => x.id === input.id && x.companyId === input.companyId);
		if (s) {
			s.status = input.status;
			s.result = input.result;
		}
	}
	async completeAssignment(input: { companyId: string; id: string; status: string }) {
		const a = this.assignments.find((x) => x.id === input.id && x.companyId === input.companyId);
		if (a) a.status = input.status;
	}
	async saveApproval(input: { companyId: string; id: string; reviewer: string; reviewerEmail?: string; summary: string; status: string; link: string; expiresAt: string }) {
		this.approvals.push({
			id: input.id,
			companyId: input.companyId,
			reviewer: input.reviewer,
			...(input.reviewerEmail ? { reviewerEmail: input.reviewerEmail } : {}),
			summary: input.summary,
			status: input.status,
			link: input.link,
			expiresAt: input.expiresAt,
		});
	}
	async decideApproval(input: { companyId: string; id: string; status: string; decision: string; decidedAt: string }) {
		const a = this.approvals.find((x) => x.id === input.id && x.companyId === input.companyId);
		if (a) {
			a.status = input.status;
			a.decision = input.decision;
		}
	}
	async addOutcome(input: { companyId: string; stepId?: string; outcome: string; evidence?: unknown }) {
		const id = crypto.randomUUID();
		this.outcomes.push({ id, companyId: input.companyId, stepId: input.stepId, outcome: input.outcome, evidence: input.evidence });
		return id;
	}
	async addAudit(input: { companyId: string; action: string; decision: unknown }) {
		const id = crypto.randomUUID();
		this.audit.push({ id, companyId: input.companyId, action: input.action, decision: input.decision });
		return id;
	}
}

// Neon HTTP client. Every write runs as one transaction: set the tenant, then write.
export class NeonRecordStore implements RecordStore {
	private sql: ReturnType<typeof neon>;
	queries = 0;

	constructor(connectionString: string) {
		this.sql = neon(connectionString);
	}

	private async write(companyId: string, statements: any[]): Promise<any> {
		this.queries++;
		const results = await this.sql.transaction([
			this.sql`SELECT set_config('app.company_id', ${companyId}, true)`,
			...statements,
		]);
		return results[results.length - 1];
	}

	async createAssignment(input: { companyId: string; conversationId: string; assignedTo: string }) {
		const rows = await this.write(input.companyId, [
			this.sql`INSERT INTO assignments (company_id, conversation_id, assigned_to)
				VALUES (${input.companyId}, ${input.conversationId}, ${input.assignedTo}) RETURNING id`,
		]);
		return rows[0].id as string;
	}
	async addStep(input: { companyId: string; assignmentId: string; stepName: string; status?: string; result?: unknown }) {
		const result = input.result === undefined ? null : JSON.stringify(input.result);
		const rows = await this.write(input.companyId, [
			this.sql`INSERT INTO steps (assignment_id, company_id, step_name, status, result)
				VALUES (${input.assignmentId}::uuid, ${input.companyId}, ${input.stepName}, ${input.status ?? "pending"}, ${result}::jsonb) RETURNING id`,
		]);
		return rows[0].id as string;
	}
	async completeStep(input: { companyId: string; id: string; status: string; result?: unknown }) {
		const result = input.result === undefined ? null : JSON.stringify(input.result);
		await this.write(input.companyId, [
			this.sql`UPDATE steps SET status = ${input.status}, result = ${result}::jsonb, completed_at = now()
				WHERE id = ${input.id}::uuid`,
		]);
	}
	async completeAssignment(input: { companyId: string; id: string; status: string }) {
		await this.write(input.companyId, [
			this.sql`UPDATE assignments SET status = ${input.status}, updated_at = now() WHERE id = ${input.id}::uuid`,
		]);
	}
	async saveApproval(input: { companyId: string; id: string; reviewer: string; reviewerEmail?: string; summary: string; status: string; link: string; expiresAt: string }) {
		await this.write(input.companyId, [
			this.sql`INSERT INTO approvals (id, company_id, reviewer, reviewer_email, summary, status, link, expires_at)
				VALUES (${input.id}::uuid, ${input.companyId}, ${input.reviewer}, ${input.reviewerEmail ?? null}, ${input.summary}, ${input.status}, ${input.link}, ${input.expiresAt}::timestamptz)
				ON CONFLICT (id) DO NOTHING`,
		]);
	}
	async decideApproval(input: { companyId: string; id: string; status: string; decision: string; decidedAt: string }) {
		await this.write(input.companyId, [
			this.sql`UPDATE approvals SET status = ${input.status}, decision = ${input.decision}, decided_at = ${input.decidedAt}::timestamptz
				WHERE id = ${input.id}::uuid`,
		]);
	}
	async addOutcome(input: { companyId: string; stepId?: string; outcome: string; evidence?: unknown }) {
		const evidence = input.evidence === undefined ? null : JSON.stringify(input.evidence);
		const rows = await this.write(input.companyId, [
			this.sql`INSERT INTO outcomes (company_id, step_id, outcome, evidence)
				VALUES (${input.companyId}, ${input.stepId ? input.stepId : null}::uuid, ${input.outcome}, ${evidence}::jsonb) RETURNING id`,
		]);
		return rows[0].id as string;
	}
	async addAudit(input: { companyId: string; action: string; decision: unknown }) {
		const rows = await this.write(input.companyId, [
			this.sql`INSERT INTO audit_log (company_id, action, decision)
				VALUES (${input.companyId}, ${input.action}, ${JSON.stringify(input.decision)}::jsonb) RETURNING id`,
		]);
		return rows[0].id as string;
	}
}

// Accept a value pasted as: psql 'postgresql://...'
export function normalizeDatabaseUrl(raw?: string): string | undefined {
	if (!raw) return undefined;
	let v = raw.trim().replace(/^"|"$/g, "").trim();
	const wrapped = /^psql\s+['"]([^'"]+)['"]$/.exec(v);
	if (wrapped && wrapped[1]) v = wrapped[1];
	return v || undefined;
}

export function createRecordStore(env: { DATABASE_URL?: string }): RecordStore {
	const url = normalizeDatabaseUrl(env.DATABASE_URL);
	return url ? new NeonRecordStore(url) : new MemoryRecordStore();
}
