// Run fifty made-up jobs on the Neon dev branch and measure what they cost.
// Each job is one monthly close for one small shop: 4-7 transactions, a few expenses
// with receipts, through the same record_expense flow and governed door the worker uses.
// Customer records go through the native-neon adapter (real Neon, non-bypass app role under
// forced RLS). Worker records go to Neon. Model turns use recorded answers (no network call).
// Run: bun scripts/run-jobs.ts
import { writeFileSync } from "node:fs";
import { openSql, readDevVar } from "./db.mjs";
import { NeonRecordStore, normalizeDatabaseUrl } from "../src/record-store";
import { NativeNeonAdapter } from "../src/dsor/native-neon";
import { GovernedDoor } from "../src/dsor/door";
import { recordExpense } from "../src/record-expense";
import { citation, getRule } from "../src/ksor-rules";
import type { TenantContext, Transaction } from "../src/dsor/port";

const JOBS = 50;
const SHOPS = ["shop-a", "shop-b", "shop-c", "shop-d", "shop-e"];
const MONTHS = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
const SUPPLIERS = ["Metro Flour", "Sindh Packaging", "Karachi Supplies", "Bright Paints", "City Utilities"];

function mulberry32(seed: number) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function day(rnd: () => number, month: string): string {
	const d = 1 + Math.floor(rnd() * 27);
	return `${month}-${String(d).padStart(2, "0")}`;
}

function makeMap<K, V>(): Map<K, V> { return new Map(); }
function makeList<T>(): T[] { return []; }

const url = normalizeDatabaseUrl(readDevVar("DATABASE_URL"));
if (!url) throw new Error("DATABASE_URL missing from .dev.vars");
const store = new NeonRecordStore(url);
const adapter = new NativeNeonAdapter(url);
const admin = openSql();

// Clear the previous run's made-up rows for these companies (audit_log is append-only and keeps earlier rows).
for (const shop of SHOPS) {
	const companyId = `madeup-${shop}`;
	await admin.transaction([
		admin`SELECT set_config('app.company_id', ${companyId}, true)`,
		admin`DELETE FROM outcomes WHERE company_id = ${companyId}`,
		admin`DELETE FROM steps WHERE company_id = ${companyId}`,
		admin`DELETE FROM approvals WHERE company_id = ${companyId}`,
		admin`DELETE FROM assignments WHERE company_id = ${companyId}`,
		admin`DELETE FROM receipts WHERE company_id = ${companyId}`,
		admin`DELETE FROM documents WHERE company_id = ${companyId}`,
		admin`DELETE FROM journal_entries WHERE company_id = ${companyId}`,
		admin`DELETE FROM periods WHERE company_id = ${companyId}`,
		admin`DELETE FROM transactions WHERE company_id = ${companyId}`,
		admin`DELETE FROM accounts WHERE company_id = ${companyId}`,
	]);
}

const rnd = mulberry32(1818);
const rule = getRule("04-receipt");
const ruleRef = rule ? citation(rule) : "no-rule";

// Seed 25 shop-month pairs with 4-7 made-up bank transactions and an owner membership.
const seeded = makeMap<string, Transaction[]>();
for (const shop of SHOPS) {
	for (const month of MONTHS) {
		const companyId = `madeup-${shop}`;
		const ctx: TenantContext = { companyId, userId: `owner-${shop}`, role: "owner" };
		const count = 4 + Math.floor(rnd() * 4);
		const txs: Transaction[] = [];
		for (let i = 0; i < count; i++) {
			txs.push({
				id: crypto.randomUUID(),
				date: day(rnd, month),
				description: SUPPLIERS[Math.floor(rnd() * SUPPLIERS.length)]!,
				amount: { amount: String(500 + Math.floor(rnd() * 4000)), currency: "PKR" },
				category: null,
			});
		}
		await adapter.seedData(ctx, { member: { role: "owner" }, transactions: txs });
		seeded.set(`${companyId}|${month}`, txs);
	}
}

const kinds: Record<string, number> = { recorded: 0, waits_for_approval: 0, asks_owner: 0, possible_duplicate: 0 };
const perJob = makeList<{ job: number; shop: string; month: string; ms: number; writes: number; expenses: number; outcomes: string[] }>();
const startedAt = new Date();
const totalStart = performance.now();

for (let job = 0; job < JOBS; job++) {
	const shop = SHOPS[job % SHOPS.length]!;
	const month = MONTHS[Math.floor(job / SHOPS.length) % MONTHS.length]!;
	const companyId = `madeup-${shop}`;
	const conversationId = `job-${job + 1}`;
	const ctx: TenantContext = { companyId, userId: `owner-${shop}`, role: "owner" };
	const txs = seeded.get(`${companyId}|${month}`) ?? [];

	const jobStart = performance.now();
	const adapterBefore = adapter.queries;
	const storeBefore = store.queries;

	const audit = async (row: { companyId: string; action: string; decision: Record<string, unknown> }) => {
		await store.addAudit({ companyId: row.companyId, action: row.action, decision: row.decision });
	};
	const door = new GovernedDoor(adapter, { audit });

	const assignmentId = await store.createAssignment({ companyId, conversationId, assignedTo: "worker" });
	const promptStepId = await store.addStep({ companyId, assignmentId, stepName: "prompt", status: "completed", result: { text: "monthly close" } });

	const expenseCount = 2 + Math.floor(rnd() * 3);
	const outcomes: string[] = [];
	for (let e = 0; e < expenseCount; e++) {
		const supplier = SUPPLIERS[Math.floor(rnd() * SUPPLIERS.length)]!;
		const date = day(rnd, month);
		const roll = rnd();
		const unreadable = roll < 0.07;
		const duplicate = roll >= 0.07 && roll < 0.18; // same supplier/date/amount as a seeded bank line
		const overThreshold = roll >= 0.18 && roll < 0.32;
		const amount = overThreshold ? String(6000 + Math.floor(rnd() * 4000)) : String(800 + Math.floor(rnd() * 3500));
		let receipt: any;
		if (unreadable) receipt = { readable: false };
		else {
			let rSupplier = supplier;
			let rDate = date;
			let rAmount = amount;
			if (duplicate) {
				const existing = txs[Math.floor(rnd() * Math.max(1, txs.length))];
				if (existing) {
					rSupplier = existing.description;
					rDate = existing.date;
					rAmount = existing.amount.amount;
				}
			}
			receipt = { readable: true, hash: `h-${companyId}-${month}-${e}-${Math.floor(rnd() * 1e9)}`, supplier: rSupplier, date: rDate, amount: rAmount, currency: "PKR" };
		}
		const result = await recordExpense(door, ctx, { message: `paid ${amount} to ${supplier}`, receipt });
		kinds[result.status] = (kinds[result.status] ?? 0) + 1;
		outcomes.push(result.status);

		await store.addStep({ companyId, assignmentId, stepName: "record_expense", status: result.status, result });
		if (result.status === "waits_for_approval") {
			await store.saveApproval({
				companyId,
				id: result.approvalId,
				reviewer: "owner",
				summary: `Expense at ${receipt.supplier ?? "supplier"} over 5000 PKR needs owner approval`,
				status: "pending",
				link: result.approvalLink,
				expiresAt: new Date(Date.now() + result.expiresInHours * 3600_000).toISOString(),
			});
		}
	}

	await store.addOutcome({ companyId, stepId: promptStepId, outcome: `job ${job + 1}: ${outcomes.join(", ")}`, evidence: { job: job + 1, shop, month, receiptRule: ruleRef } });
	await store.completeAssignment({ companyId, id: assignmentId, status: "completed" });

	const ms = Math.round(performance.now() - jobStart);
	const writes = adapter.queries - adapterBefore + (store.queries - storeBefore);
	perJob.push({ job: job + 1, shop, month, ms, writes, expenses: expenseCount, outcomes });
}

const totalMs = Math.round(performance.now() - totalStart);
const avg = (fn: (j: (typeof perJob)[number]) => number) => perJob.reduce((s, j) => s + fn(j), 0) / perJob.length;
const totalWrites = perJob.reduce((s, j) => s + j.writes, 0);
const totalExpenses = kinds.recorded + kinds.waits_for_approval + kinds.asks_owner + kinds.possible_duplicate;

// Every write transaction runs set_config + the query: two SQL statements per transaction.
const summary = {
	ranAt: startedAt.toISOString(),
	jobs: JOBS,
	shops: SHOPS.length,
	months: MONTHS,
	wallMs: totalMs,
	neonWrites: totalWrites,
	neonStatements: totalWrites * 2,
	avgWritesPerJob: Number(avg((j) => j.writes).toFixed(2)),
	avgStatementsPerJob: Number((avg((j) => j.writes) * 2).toFixed(2)),
	avgJobMs: Math.round(avg((j) => j.ms)),
	p95JobMs: perJob.map((j) => j.ms).sort((a, b) => a - b)[Math.floor(perJob.length * 0.95)] ?? 0,
	expenses: totalExpenses,
	expenseOutcomes: kinds,
	receiptRule: ruleRef,
	modelTurns: "recorded answers (no network model call)",
};

const verified: Record<string, number> = {};
for (const shop of SHOPS) {
	const companyId = `madeup-${shop}`;
	const [, a, s, ap, o, j, d] = await admin.transaction([
		admin`SELECT set_config('app.company_id', ${companyId}, true)`,
		admin`SELECT count(*)::int AS n FROM assignments WHERE company_id = ${companyId}`,
		admin`SELECT count(*)::int AS n FROM steps WHERE company_id = ${companyId}`,
		admin`SELECT count(*)::int AS n FROM approvals WHERE company_id = ${companyId}`,
		admin`SELECT count(*)::int AS n FROM outcomes WHERE company_id = ${companyId}`,
		admin`SELECT count(*)::int AS n FROM journal_entries WHERE company_id = ${companyId}`,
		admin`SELECT count(*)::int AS n FROM documents WHERE company_id = ${companyId}`,
	]);
	verified[companyId] = a[0].n + s[0].n + ap[0].n + o[0].n + j[0].n + d[0].n;
}
const out: any = summary;
out.readBackTotals = verified;
out.readBackRows = Object.values(verified).reduce((x, y) => x + y, 0);

writeFileSync("docs/jobs-run.json", JSON.stringify({ summary: out, perJob }, null, 2));
console.log(JSON.stringify(out, null, 2));
