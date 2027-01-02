// Outbox: an event is recorded in the same transaction as the change that caused it,
// so neither happens without the other. A consumer accepts each event once by event_id.
import { neon } from "@neondatabase/serverless";

export type OutboxEvent = { id: string; companyId: string; eventId: string; kind: string; payload: unknown; processedAt?: string };

export type OutboxStore = {
	record(input: { companyId: string; eventId: string; kind: string; payload: unknown }): Promise<string>;
	get(input: { companyId: string; eventId: string }): Promise<OutboxEvent | null>;
	markProcessed(input: { companyId: string; eventId: string }): Promise<void>;
	claim(input: { companyId: string; eventId: string }): Promise<boolean>;
	release(input: { companyId: string; eventId: string }): Promise<void>;
	listPending(input: { companyId: string }): Promise<OutboxEvent[]>;
};

export class MemoryOutboxStore implements OutboxStore {
	events: OutboxEvent[] = [];
	async record(input: { companyId: string; eventId: string; kind: string; payload: unknown }) {
		const existing = this.events.find((e) => e.companyId === input.companyId && e.eventId === input.eventId);
		if (existing) return existing.id;
		const id = crypto.randomUUID();
		this.events.push({ id, companyId: input.companyId, eventId: input.eventId, kind: input.kind, payload: input.payload });
		return id;
	}
	async get(input: { companyId: string; eventId: string }) {
		return this.events.find((e) => e.companyId === input.companyId && e.eventId === input.eventId) ?? null;
	}
	async markProcessed(input: { companyId: string; eventId: string }) {
		const e = this.events.find((x) => x.companyId === input.companyId && x.eventId === input.eventId);
		if (e) e.processedAt = new Date().toISOString();
	}
	async claim(input: { companyId: string; eventId: string }) {
		const e = this.events.find((x) => x.companyId === input.companyId && x.eventId === input.eventId);
		if (!e || e.processedAt) return false;
		e.processedAt = new Date().toISOString();
		return true;
	}
	async release(input: { companyId: string; eventId: string }) {
		const e = this.events.find((x) => x.companyId === input.companyId && x.eventId === input.eventId);
		if (e) e.processedAt = undefined;
	}
	async listPending(input: { companyId: string }) {
		return this.events.filter((e) => e.companyId === input.companyId && !e.processedAt);
	}
}

export class NeonOutboxStore implements OutboxStore {
	private sql: ReturnType<typeof neon>;
	queries = 0;
	constructor(connectionString: string) {
		this.sql = neon(connectionString);
	}
	private async write(companyId: string, statements: any[]): Promise<any> {
		this.queries++;
		const results = await this.sql.transaction([this.sql`SELECT set_config('app.company_id', ${companyId}, true)`, ...statements]);
		return (results as any[])[(results as any[]).length - 1];
	}
	async record(input: { companyId: string; eventId: string; kind: string; payload: unknown }) {
		const payload = JSON.stringify(input.payload ?? {});
		const rows = await this.write(input.companyId, [
			this.sql`INSERT INTO outbox (company_id, event_id, kind, payload)
				VALUES (${input.companyId}, ${input.eventId}, ${input.kind}, ${payload}::jsonb)
				ON CONFLICT (company_id, event_id) DO NOTHING RETURNING id`,
		]);
		const r = rows as any;
		if (r && r.length > 0) return r[0].id as string;
		const foundRes = await this.sql.transaction([this.sql`SELECT set_config('app.company_id', ${input.companyId}, true)`, this.sql`SELECT id FROM outbox WHERE company_id = ${input.companyId} AND event_id = ${input.eventId}`]);
		const found = (foundRes as any[])[1] as any[];
		return found[0].id as string;
	}
	async get(input: { companyId: string; eventId: string }) {
		const results = await this.sql.transaction([this.sql`SELECT set_config('app.company_id', ${input.companyId}, true)`, this.sql`SELECT id, company_id, event_id, kind, payload, processed_at FROM outbox WHERE company_id = ${input.companyId} AND event_id = ${input.eventId}`]);
		const rows = (results as any[])[1];
		const r2 = rows as any[];
		if (!r2 || r2.length === 0) return null;
		const r = r2[0];
		return { id: r.id as string, companyId: r.company_id as string, eventId: r.event_id as string, kind: r.kind as string, payload: r.payload, processedAt: r.processed_at ? new Date(r.processed_at).toISOString() : undefined };
	}
	async markProcessed(input: { companyId: string; eventId: string }) {
		await this.write(input.companyId, [
			this.sql`UPDATE outbox SET processed_at = now() WHERE company_id = ${input.companyId} AND event_id = ${input.eventId}`,
		]);
	}
	// Atomic claim: only one consumer can move processed_at from NULL to a time.
	async claim(input: { companyId: string; eventId: string }) {
		const rows = await this.write(input.companyId, [
			this.sql`UPDATE outbox SET processed_at = now()
				WHERE company_id = ${input.companyId} AND event_id = ${input.eventId} AND processed_at IS NULL
				RETURNING id`,
		]);
		return Array.isArray(rows) && rows.length > 0;
	}
	// Release a claim when the handler failed, so another run can try again.
	async release(input: { companyId: string; eventId: string }) {
		await this.write(input.companyId, [
			this.sql`UPDATE outbox SET processed_at = NULL WHERE company_id = ${input.companyId} AND event_id = ${input.eventId}`,
		]);
	}
	async listPending(input: { companyId: string }) {
		const results = await this.sql.transaction([this.sql`SELECT set_config('app.company_id', ${input.companyId}, true)`, this.sql`SELECT id, company_id, event_id, kind, payload, processed_at FROM outbox WHERE company_id = ${input.companyId} AND processed_at IS NULL`]);
		const rows = (results as any[])[1];
		return ((rows ?? []) as any[]).map((r: any) => ({ id: r.id as string, companyId: r.company_id as string, eventId: r.event_id as string, kind: r.kind as string, payload: r.payload, processedAt: undefined }));
	}
}

export function createOutboxStore(env: { DATABASE_URL?: string }): OutboxStore {
	const url = env.DATABASE_URL;
	let v = url ? url.trim().replace(/^"|"$/g, "").trim() : undefined;
	return v ? new NeonOutboxStore(v) : new MemoryOutboxStore();
}

// Accept an event once. The claim is atomic (one UPDATE ... WHERE processed_at IS NULL),
// so two consumers that run at the same time cannot both handle it. If the handler fails,
// the claim is released and the error goes back to the caller.
export async function consumeOnce(store: OutboxStore, companyId: string, eventId: string, handler: () => Promise<void>): Promise<{ accepted: boolean }> {
	const ev = await store.get({ companyId, eventId });
	if (!ev) return { accepted: false };
	if (ev.processedAt) return { accepted: false };
	const claimed = await store.claim({ companyId, eventId });
	if (!claimed) return { accepted: false };
	try {
		await handler();
	} catch (err) {
		await store.release({ companyId, eventId });
		throw err;
	}
	return { accepted: true };
}
