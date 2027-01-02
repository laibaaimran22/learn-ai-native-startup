// The case file (SSoR)
import { neon } from "@neondatabase/serverless";

export type Origin = "observed" | "confirmed" | "reported" | "inferred";
export type RecordKind = "episode" | "claim" | "decision";

export type Matter = { id: string; companyId: string; key: string; status: string };

export type CaseRecord = {
	id: string;
	companyId: string;
	matterId: string;
	kind: RecordKind;
	origin: Origin;
	validFrom: string;
	recordedAt: string;
	supersedes?: string;
	payload: unknown;
	ksorVersions: string[];
	evidenceId?: string;
};

export type CaseFileStore = {
	createMatter(input: { companyId: string; key: string }): Promise<string>;
	getMatter(input: { companyId: string; key: string }): Promise<Matter | null>;
	appendRecord(input: {
		companyId: string;
		matterId: string;
		kind: RecordKind;
		origin: Origin;
		validFrom: string;
		payload: unknown;
		ksorVersions?: string[];
		evidenceId?: string;
		supersedes?: string;
	}): Promise<string>;
	listRecords(input: { companyId: string; matterId: string }): Promise<CaseRecord[]>;
};

export const ORIGINS: Origin[] = ["observed", "confirmed", "reported", "inferred"];
export const KINDS: RecordKind[] = ["episode", "claim", "decision"];

export class MemoryCaseFileStore implements CaseFileStore {
	matters: Matter[] = [];
	records: CaseRecord[] = [];

	async createMatter(input: { companyId: string; key: string }) {
		const existing = this.matters.find((m) => m.companyId === input.companyId && m.key === input.key);
		if (existing) return existing.id;
		const id = crypto.randomUUID();
		this.matters.push({ id, companyId: input.companyId, key: input.key, status: "open" });
		return id;
	}
	async getMatter(input: { companyId: string; key: string }) {
		return this.matters.find((m) => m.companyId === input.companyId && m.key === input.key) ?? null;
	}
	async appendRecord(input: { companyId: string; matterId: string; kind: RecordKind; origin: Origin; validFrom: string; payload: unknown; ksorVersions?: string[]; evidenceId?: string; supersedes?: string }) {
		if (!ORIGINS.includes(input.origin)) throw new Error("invalid origin");
		const id = crypto.randomUUID();
		this.records.push({
			id,
			companyId: input.companyId,
			matterId: input.matterId,
			kind: input.kind,
			origin: input.origin,
			validFrom: new Date(input.validFrom).toISOString(),
			recordedAt: new Date().toISOString(),
			supersedes: input.supersedes,
			payload: input.payload,
			ksorVersions: input.ksorVersions ?? [],
			evidenceId: input.evidenceId,
		});
		return id;
	}
	async listRecords(input: { companyId: string; matterId: string }) {
		return this.records
			.filter((r) => r.companyId === input.companyId && r.matterId === input.matterId)
			.sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
	}
}

export class NeonCaseFileStore implements CaseFileStore {
	private sql: any;
	queries = 0;
	constructor(connectionString: string) {
		this.sql = neon(connectionString);
	}
	private async write(companyId: string, statements: any[]): Promise<any> {
		this.queries++;
		const results = await this.sql.transaction([this.sql`SELECT set_config('app.company_id', ${companyId}, true)`, ...statements]);
		return results[results.length - 1];
	}
	async createMatter(input: { companyId: string; key: string }) {
		const rows = await this.write(input.companyId, [
			this.sql`INSERT INTO matters (company_id, key) VALUES (${input.companyId}, ${input.key})
				ON CONFLICT (company_id, key) DO NOTHING RETURNING id`,
		]);
		if (rows && rows.length > 0) return rows[0].id as string;
		const foundRes = await this.sql.transaction([this.sql`SELECT set_config('app.company_id', ${input.companyId}, true)`, this.sql`SELECT id FROM matters WHERE company_id = ${input.companyId} AND key = ${input.key}`]);
		const found = (foundRes as any[])[1] as any[];
		return found[0].id as string;
	}
	async getMatter(input: { companyId: string; key: string }) {
		const results = await this.sql.transaction([this.sql`SELECT set_config('app.company_id', ${input.companyId}, true)`, this.sql`SELECT id, company_id, key, status FROM matters WHERE company_id = ${input.companyId} AND key = ${input.key}`]);
		const rows = (results as any[])[1] as any[];
		if (!rows || rows.length === 0) return null;
		return { id: rows[0].id as string, companyId: rows[0].company_id as string, key: rows[0].key as string, status: rows[0].status as string };
	}
	async appendRecord(input: { companyId: string; matterId: string; kind: RecordKind; origin: Origin; validFrom: string; payload: unknown; ksorVersions?: string[]; evidenceId?: string; supersedes?: string }) {
		if (!ORIGINS.includes(input.origin)) throw new Error("invalid origin");
		const payload = JSON.stringify(input.payload ?? {});
		const ksor = JSON.stringify(input.ksorVersions ?? []);
		const rows = await this.write(input.companyId, [
			this.sql`INSERT INTO case_records (company_id, matter_id, kind, origin, valid_from, payload, ksor_versions, evidence_id, supersedes)
				VALUES (${input.companyId}, ${input.matterId}::uuid, ${input.kind}, ${input.origin}, ${input.validFrom}::timestamptz, ${payload}::jsonb, ${ksor}::jsonb, ${input.evidenceId ?? null}::uuid, ${input.supersedes ?? null}::uuid) RETURNING id`,
		]);
		return rows[0].id as string;
	}
	async listRecords(input: { companyId: string; matterId: string }) {
		const results = await this.sql.transaction([this.sql`SELECT set_config('app.company_id', ${input.companyId}, true)`, this.sql`SELECT id, company_id, matter_id, kind, origin, valid_from, recorded_at, supersedes, payload, ksor_versions, evidence_id
			FROM case_records WHERE company_id = ${input.companyId} AND matter_id = ${input.matterId}::uuid ORDER BY recorded_at`]);
		const rows = (results as any[])[1] as any[];
		return (rows ?? []).map((r: any) => ({
			id: r.id as string,
			companyId: r.company_id as string,
			matterId: r.matter_id as string,
			kind: r.kind as RecordKind,
			origin: r.origin as Origin,
			validFrom: new Date(r.valid_from).toISOString(),
			recordedAt: new Date(r.recorded_at).toISOString(),
			supersedes: r.supersedes ? String(r.supersedes) : undefined,
			payload: r.payload,
			ksorVersions: (r.ksor_versions ?? []) as string[],
			evidenceId: r.evidence_id ? String(r.evidence_id) : undefined,
		}));
	}
}

export function createCaseFileStore(env: { DATABASE_URL?: string }): CaseFileStore {
	const url = env.DATABASE_URL;
	let v = url ? url.trim().replace(/^"|"$/g, "").trim() : undefined;
	return v ? new NeonCaseFileStore(v) : new MemoryCaseFileStore();
}
