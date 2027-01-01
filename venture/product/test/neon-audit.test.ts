// Integration checks on the real Neon dev branch: forced RLS, append-only audit log,
// and the door writing its decisions and intent rows to Neon.
import { describe, it, expect } from "vitest";
import { env } from "cloudflare:workers";
import { neon } from "@neondatabase/serverless";
import { NativeNeonAdapter } from "../src/dsor/native-neon";
import { GovernedDoor } from "../src/dsor/door";
import { NeonRecordStore, normalizeDatabaseUrl } from "../src/record-store";
import type { TenantContext } from "../src/dsor/port";

const url = normalizeDatabaseUrl((env as unknown as { DATABASE_URL?: string }).DATABASE_URL);
if (!url) throw new Error("DATABASE_URL is required in the test env (.dev.vars)");

const sql = neon(url);

describe("Neon dev branch (native adapter)", () => {
	it("audit_log is append-only: UPDATE and DELETE fail, RLS hides other companies' rows", async () => {
		const tag = crypto.randomUUID().slice(0, 8);
		const companyA = `rls-a-${tag}`;
		const companyB = `rls-b-${tag}`;
		const rows = await sql.transaction([
			sql`SELECT set_config('app.company_id', ${companyA}, true)`,
			sql`INSERT INTO audit_log (company_id, action, decision) VALUES (${companyA}, 'test.insert', '{"ok":true}'::jsonb) RETURNING id::text AS id`,
		]);
		const id = rows[1]![0]!.id as string;
		await expect(
			sql.transaction([
				sql`SELECT set_config('app.company_id', ${companyA}, true)`,
				sql`UPDATE audit_log SET action = 'tamper' WHERE id = ${id}::uuid`,
			]),
		).rejects.toThrow(/append-only|permission denied/i);
		await expect(
			sql.transaction([sql`SELECT set_config('app.company_id', ${companyA}, true)`, sql`DELETE FROM audit_log WHERE id = ${id}::uuid`]),
		).rejects.toThrow(/append-only|permission denied/i);
		// Company B cannot see company A's audit row (forced RLS).
		const seen = await sql.transaction([
			sql`SELECT set_config('app.company_id', ${companyB}, true)`,
			sql`SELECT count(*)::int AS n FROM audit_log WHERE id = ${id}::uuid`,
		]);
		expect(seen[1]![0]!.n).toBe(0);
	});

	it("the door writes decision, intent and evidence rows to the Neon audit table and enforces authority from the database", async () => {
		const tag = crypto.randomUUID().slice(0, 8);
		const companyId = `door-${tag}`;
		const ctx: TenantContext = { companyId, userId: "user-owner", role: "owner" };
		const adapter = new NativeNeonAdapter(url!);
		let auditWrites = 0;
		const records = new NeonRecordStore(url!);
		const door = new GovernedDoor(adapter, {
			audit: async (row) => {
				auditWrites++;
				await records.addAudit({ companyId: row.companyId, action: row.action, decision: row.decision });
			},
		});

		// No membership yet -> refused, refusal still recorded in Neon audit_log.
		const refused = await door.listTransactions(ctx, "2026-11");
		expect(refused).toHaveLength(0);
		expect(auditWrites).toBe(1);

		// Add the member in Neon and post an entry through the door.
		await adapter.seedData(ctx, {
			member: { role: "owner" },
			transactions: [{ id: crypto.randomUUID(), date: "2026-11-15", description: "Metro Flour", amount: { amount: "4250.00", currency: "PKR" }, category: "supplies" }],
		});
		const txs = await door.listTransactions(ctx, "2026-11");
		expect(txs).toHaveLength(1);
		const posted = await door.postEntries(
			ctx,
			[
				{
					id: "",
					date: "2026-11-15",
					description: "Metro Flour",
					idempotencyKey: `door-${tag}`,
					accounts: [
						{ accountId: "expense:supplies", debit: { amount: "4250.00", currency: "PKR" } },
						{ accountId: "cash", credit: { amount: "4250.00", currency: "PKR" } },
					],
				},
			],
			`door-${tag}`,
		);
		expect(posted.outcome).toBe("POSTED");

		const read = await sql.transaction([
			sql`SELECT set_config('app.company_id', ${companyId}, true)`,
			sql`SELECT action FROM audit_log WHERE company_id = ${companyId} ORDER BY created_at`,
		]);
		const actions = read[1]!.map((r: any) => r.action);
		expect(actions).toContain("listTransactions");
		expect(actions).toContain("postEntries");
		expect(actions).toContain("postEntries.intent");
		expect(actions).toContain("postEntries.evidence");
	});
});
