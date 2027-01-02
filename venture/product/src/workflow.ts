// MonthlyClose: the business process for one shop's month. Runs as a Cloudflare Workflow
// with a stable instance id built from company + month, so a second start finds the first.
import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers";
import { neon } from "@neondatabase/serverless";
import { createCaseFileStore, type CaseFileStore } from "./case-file";

export type CloseParams = { companyId: string; month: string };

// Pure helpers (tested directly).
export function processId(companyId: string, month: string): string {
	return `company-${companyId}-close-${month}`;
}

// The matter is one shop's month. Tenant isolation comes from the company_id column
// and the (company_id, key) uniqueness in the database, not from the key text.
export function matterKey(companyId: string, month: string): string {
	void companyId;
	return `monthly-close:${month}`;
}

// Neon returns DATE columns as JS Date objects. Convert to YYYY-MM-DD before SQL casts.
export function toDateString(value: unknown): string {
	if (value instanceof Date) return value.toISOString().slice(0, 10);
	return String(value).slice(0, 10);
}

// A review wait: returns the event payload, or on timeout records a clear state and returns null.
// Exported so the timeout branch (a review that never comes) can be tested without the runtime.
export async function waitForReview<T>(opts: {
	wait: () => Promise<{ payload?: T }>;
	onEvent: (payload: T | null) => Promise<void>;
	onTimeout: () => Promise<void>;
}): Promise<{ timedOut: boolean; payload: T | null }> {
	try {
		const ev = await opts.wait();
		const payload = (ev?.payload ?? null) as T | null;
		await opts.onEvent(payload);
		return { timedOut: false, payload };
	} catch {
		await opts.onTimeout();
		return { timedOut: true, payload: null };
	}
}

// KSoR document versions this process relies on (from ksor-admitted.json).
const CLOSE_KSOR_VERSIONS = [
	"04-receipt-required@bb95a42b6182",
	"10-month-close-signoff@77b9a7fd5f37",
	"14-owner-signoff-before-close@f08343f5c6ec",
];

function cleanUrl(u: string | undefined): string | undefined {
	if (!u) return undefined;
	const v = u.trim().replace(/^"|"$/g, "").trim();
	return v || undefined;
}

function nextMonthStart(month: string): string {
	const parts = month.split("-").map(Number);
	const y = parts[0] as number;
	const m = parts[1] as number;
	const d = new Date(Date.UTC(y, m, 1)); // m is 0-based; passing m (1-based month) gives next month
	return d.toISOString().slice(0, 10);
}

function monthStart(month: string): string {
	return `${month}-01`;
}

export class MonthlyClose extends WorkflowEntrypoint<Env, CloseParams> {
	async run(event: WorkflowEvent<CloseParams>, step: WorkflowStep) {
		const { companyId, month } = event.payload;
		const pid = processId(companyId, month);
		const key = matterKey(companyId, month);
		const ctx = this.ctx;
		const env = this.env as any;

		// Coordinator: stop switch + budget + lock. Checked before any work.
		const coord = await step.do("coordinator-check", async () => {
			const ns = (ctx as any).exports?.Coordinator as DurableObjectNamespace | undefined;
			if (!ns) return { skipped: true, ok: true };
			const stub: any = ns.get(ns.idFromName(`worker:${companyId}`));
			const status = await stub.status();
			if (status.stopped) return { skipped: false, ok: false, reason: "stopped" };
			const lock = await stub.acquireLock(companyId, month, pid);
			if (!lock.ok) return { skipped: false, ok: false, reason: lock.reason ?? "lock_failed" };
			const reserve = await stub.reserve(5);
			if (!reserve.ok) {
				await stub.releaseLock(companyId, month);
				return { skipped: false, ok: false, reason: reserve.reason ?? "budget" };
			}
			return { skipped: false, ok: true, reserved: 5 };
		});

		if (!coord.ok) {
			return { processId: pid, status: "halted", reason: coord.reason };
		}

		const store: CaseFileStore = createCaseFileStore(env);
		const url = cleanUrl(env.DATABASE_URL);

		// Stop switch: checked before every new step. A step already running finishes.
		const stopRequested = async (label: string): Promise<boolean> => {
			const r = await step.do(`stop-check-${label}`, async () => {
				const ns = (ctx as any).exports?.Coordinator as DurableObjectNamespace | undefined;
				if (!ns) return { stopped: false };
				const stub: any = ns.get(ns.idFromName(`worker:${companyId}`));
				const st = await stub.status();
				return { stopped: !!st.stopped };
			});
			return !!r.stopped;
		};

		// Create or fetch the matter (idempotent).
		const matterId = await step.do("open-matter", async () => {
			return await store.createMatter({ companyId, key });
		});

		const halt = async (label: string) => {
			await step.do(`record-halt-${label}`, async () => {
				await store.appendRecord({
					companyId,
					matterId,
					kind: "claim",
					origin: "observed",
					validFrom: new Date().toISOString(),
					payload: { status: "halted_by_stop", before: label },
					ksorVersions: [],
				});
				return { recorded: true };
			});
			await step.do(`coordinator-halt-${label}`, async () => {
				const ns = (ctx as any).exports?.Coordinator as DurableObjectNamespace | undefined;
				if (!ns) return { skipped: true };
				const stub: any = ns.get(ns.idFromName(`worker:${companyId}`));
				await stub.releaseLock(companyId, month);
				await stub.refund(5);
				return { released: true };
			});
			return { processId: pid, status: "halted", reason: "stopped", before: label };
		};

		// Record the decision to start before acting.
		await step.do("record-start-decision", async () => {
			await store.appendRecord({
				companyId,
				matterId,
				kind: "decision",
				origin: "inferred",
				validFrom: new Date().toISOString(),
				payload: { decision: "start_monthly_close", processId: pid, month },
				ksorVersions: CLOSE_KSOR_VERSIONS,
			});
			return { recorded: true };
		});

		// Episode: process started.
		await step.do("started", async () => {
			await store.appendRecord({
				companyId,
				matterId,
				kind: "episode",
				origin: "observed",
				validFrom: new Date().toISOString(),
				payload: { processId: pid, startedAt: new Date().toISOString() },
				ksorVersions: [],
			});
			return { processId: pid, startedAt: new Date().toISOString() };
		});

		if (await stopRequested("reconcile")) return halt("reconcile");

		// Reconcile: read accounts and transactions for the month from Neon.
		const reconciled = await step.do("reconcile", async () => {
			await store.appendRecord({
				companyId,
				matterId,
				kind: "decision",
				origin: "inferred",
				validFrom: new Date().toISOString(),
				payload: { decision: "reconcile_accounts", month },
				ksorVersions: CLOSE_KSOR_VERSIONS,
			});
			let matched: { id: string; description: string; amount: number; category: string; date: string }[] = [];
			let exceptions: { id: string; description: string; amount: number; date: string }[] = [];
			if (url) {
				const sql = neon(url);
				const rows = await sql.transaction([
					sql`SELECT set_config('app.company_id', ${companyId}, true)`,
					sql`SELECT id, date, description, amount, category FROM transactions WHERE company_id = ${companyId} AND date >= ${monthStart(month)}::date AND date < ${nextMonthStart(month)}::date`,
				]);
				const txs = (rows as any[])[1] as any[];
				for (const t of txs ?? []) {
					const amount = Number(t.amount);
					const date = toDateString(t.date);
					if (t.category && amount !== 0) {
						matched.push({ id: String(t.id), description: String(t.description), amount, category: String(t.category), date });
					} else {
						exceptions.push({ id: String(t.id), description: String(t.description), amount, date });
					}
				}
			}
			await store.appendRecord({
				companyId,
				matterId,
				kind: "episode",
				origin: "observed",
				validFrom: new Date().toISOString(),
				payload: { matched: matched.map((m) => m.id), exceptions: exceptions.map((e) => e.id), reconciledAt: new Date().toISOString() },
				ksorVersions: [],
			});
			return { companyId, month, matched, exceptions };
		});

		if (await stopRequested("post-matches")) return halt("post-matches");

		const postedResult = await step.do("post-matches", async () => {
			await store.appendRecord({
				companyId,
				matterId,
				kind: "decision",
				origin: "inferred",
				validFrom: new Date().toISOString(),
				payload: { decision: "post_matches", count: reconciled.matched.length },
				ksorVersions: CLOSE_KSOR_VERSIONS,
			});
			let posted = 0;
			const entryIds: string[] = [];
			if (url) {
				const sql = neon(url);
				for (const m of reconciled.matched) {
					const idem = `close:${month}:tx:${m.id}`;
					const res = await sql.transaction([
						sql`SELECT set_config('app.company_id', ${companyId}, true)`,
						sql`INSERT INTO journal_entries (company_id, date, description, accounts, idempotency_key)
							VALUES (${companyId}, ${m.date}::date, ${m.description}, ${JSON.stringify([{ account: m.category, amount: m.amount }])}::jsonb, ${idem})
							ON CONFLICT (company_id, idempotency_key) DO NOTHING RETURNING id`,
					]);
					const inserted = ((res as any[])[1] ?? []) as any[];
					posted += inserted.length;
					for (const row of inserted) entryIds.push(String(row.id));
				}
			}
			// Evidence by ID: the journal entry ids this step wrote are kept in the case file.
			await store.appendRecord({
				companyId,
				matterId,
				kind: "episode",
				origin: "observed",
				validFrom: new Date().toISOString(),
				payload: { posted, matched: reconciled.matched.length, journalEntryIds: entryIds },
				ksorVersions: [],
				evidenceId: entryIds[0],
			});
			return { posted, matched: reconciled.matched.length, entryIds };
		});

		if (await stopRequested("collect-exceptions")) return halt("collect-exceptions");

		await step.do("collect-exceptions", async () => {
			await store.appendRecord({
				companyId,
				matterId,
				kind: "claim",
				origin: "inferred",
				validFrom: new Date().toISOString(),
				payload: { exceptions: reconciled.exceptions.map((e) => e.id), status: "awaiting_owner" },
				ksorVersions: [],
			});
			return { exceptions: reconciled.exceptions };
		});

		if (await stopRequested("owner-answers")) return halt("owner-answers");

		// Wait for owner answers (a review that never comes ends with a clear state).
		const owner = await waitForReview<unknown>({
			wait: () => step.waitForEvent("owner-answers", { type: "owner-answers", timeout: "7 days" }) as Promise<{ payload?: unknown }>,
			onEvent: async (ownerAnswers) => {
				await step.do("record-owner-answers", async () => {
					await store.appendRecord({
						companyId,
						matterId,
						kind: "episode",
						origin: "reported",
						validFrom: new Date().toISOString(),
						payload: { ownerAnswers, receivedAt: new Date().toISOString() },
						ksorVersions: [],
					});
					return { recorded: true };
				});
			},
			onTimeout: async () => {
				await step.do("record-owner-timeout", async () => {
					await store.appendRecord({
						companyId,
						matterId,
						kind: "claim",
						origin: "observed",
						validFrom: new Date().toISOString(),
						payload: { status: "owner_timed_out" },
						ksorVersions: [],
					});
					return { recorded: true };
				});
			},
		});
		const ownerTimedOut = owner.timedOut;

		if (await stopRequested("accountant-signoff")) return halt("accountant-signoff");

		// Wait for accountant sign-off.
		const accountant = await waitForReview<unknown>({
			wait: () => step.waitForEvent("accountant-signoff", { type: "accountant-signoff", timeout: "14 days" }) as Promise<{ payload?: unknown }>,
			onEvent: async (accountantSignoff) => {
				await step.do("record-accountant-signoff", async () => {
					await store.appendRecord({
						companyId,
						matterId,
						kind: "episode",
						origin: "confirmed",
						validFrom: new Date().toISOString(),
						payload: { accountantSignoff, receivedAt: new Date().toISOString() },
						ksorVersions: CLOSE_KSOR_VERSIONS,
					});
					return { recorded: true };
				});
			},
			onTimeout: async () => {
				await step.do("record-accountant-timeout", async () => {
					await store.appendRecord({
						companyId,
						matterId,
						kind: "claim",
						origin: "observed",
						validFrom: new Date().toISOString(),
						payload: { status: "accountant_timed_out" },
						ksorVersions: [],
					});
					return { recorded: true };
				});
			},
		});
		const accountantTimedOut = accountant.timedOut;

		if (await stopRequested("deliver-reports")) return halt("deliver-reports");

		await step.do("deliver-reports", async () => {
			const summary = {
				companyId,
				month,
				matched: reconciled.matched.length,
				posted: postedResult.posted,
				exceptions: reconciled.exceptions.length,
				ownerTimedOut,
				accountantTimedOut,
			};
			await store.appendRecord({
				companyId,
				matterId,
				kind: "decision",
				origin: "inferred",
				validFrom: new Date().toISOString(),
				payload: { decision: "deliver_reports", ...summary },
				ksorVersions: CLOSE_KSOR_VERSIONS,
			});
			await store.appendRecord({
				companyId,
				matterId,
				kind: "episode",
				origin: "observed",
				validFrom: new Date().toISOString(),
				payload: { delivered: true, ...summary },
				ksorVersions: [],
			});
			// Emit an outbox event so downstream consumers know the close finished.
			if (url) {
				const sql = neon(url);
				const eventId = `close.delivered:${month}`;
				await sql.transaction([
					sql`SELECT set_config('app.company_id', ${companyId}, true)`,
					sql`INSERT INTO outbox (company_id, event_id, kind, payload) VALUES (${companyId}, ${eventId}, ${"close.delivered"}, ${JSON.stringify(summary)}::jsonb) ON CONFLICT (company_id, event_id) DO NOTHING`,
				]);
			}
			return { ...summary, delivered: true };
		});

		// Release lock + settle budget.
		await step.do("coordinator-finish", async () => {
			const ns = (ctx as any).exports?.Coordinator as DurableObjectNamespace | undefined;
			if (!ns) return { skipped: true };
			const stub: any = ns.get(ns.idFromName(`worker:${companyId}`));
			await stub.releaseLock(companyId, month);
			await stub.settle(5, 5);
			return { released: true };
		});

		return { processId: pid, status: "done", ownerTimedOut, accountantTimedOut };
	}
}
