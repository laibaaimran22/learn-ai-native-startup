// Seed the Neon dev branch with made-up test data for the test companies (dev only).
// Run: bun scripts/seed-dev.ts
import { readDevVar } from "./db.mjs";
import { normalizeDatabaseUrl } from "../src/record-store";
import { NativeNeonAdapter } from "../src/dsor/native-neon";
import type { TenantContext, Transaction } from "../src/dsor/port";

const url = normalizeDatabaseUrl(readDevVar("DATABASE_URL"));
if (!url) throw new Error("DATABASE_URL missing from .dev.vars");
const adapter = new NativeNeonAdapter(url);

function uuidFor(prefix: string, n: number): string {
	const hex = n.toString(16).padStart(12, "0");
	const p = prefix.padEnd(8, "0").slice(0, 8);
	return `${p}-0000-4000-8000-${hex}`;
}

const shops: { company: string; total: number; count: number; supplier: string }[] = [
	{ company: "shop-a", total: 12000, count: 4, supplier: "Metro Flour" },
	{ company: "shop-b", total: 8000, count: 2, supplier: "Sindh Packaging" },
];

let txSeq = 1;
for (const shop of shops) {
	const ctx: TenantContext = { companyId: shop.company, userId: "test-user", role: "owner" };
	const transactions: Transaction[] = [];
	const each = String(Math.round((shop.total / shop.count) * 100) / 100);
	for (let i = 0; i < shop.count; i++) {
		transactions.push({
			id: uuidFor("a0000000", txSeq++),
			date: `2026-11-${String(3 + i * 5).padStart(2, "0")}`,
			description: `${shop.supplier} supplies`,
			amount: { amount: each, currency: "PKR" },
			category: "supplies",
		});
	}
	await adapter.seedData(ctx, {
		member: { role: "owner" },
		accounts: [
			{ id: uuidFor("b0000000", 1), name: "Cash", type: "asset" },
			{ id: uuidFor("b0000000", 2), name: "Supplies expense", type: "expense" },
		],
		transactions,
	});
	console.log(`seeded ${shop.company}: ${transactions.length} transactions, member test-user (owner)`);
}
