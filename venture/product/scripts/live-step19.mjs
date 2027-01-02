import { NeonCaseFileStore } from "../src/case-file.ts";
import { NeonOutboxStore } from "../src/outbox.ts";

// Load env from .dev.vars
const fs = await import("node:fs");
const raw = fs.readFileSync(".dev.vars", "utf8");
for (const line of raw.split(/\r?\n/)) {
	const m = line.match(/^([A-Z_]+)=(.*)$/);
	if (m) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const url = process.env.DATABASE_URL;
console.log("using app role url");

const cf = new NeonCaseFileStore(url);
const m = await cf.createMatter({ companyId: "live-co", key: "live-co|2026-11" });
const r1 = await cf.appendRecord({ companyId: "live-co", matterId: m, kind: "episode", origin: "observed", validFrom: "2026-11-01T00:00:00Z", payload: { matched: 3 } });
const r2 = await cf.appendRecord({ companyId: "live-co", matterId: m, kind: "decision", origin: "inferred", validFrom: "2026-11-01T00:00:00Z", payload: { action: "post" }, ksorVersions: ["04-receipt-required@bb95a42b6182"] });
const recs = await cf.listRecords({ companyId: "live-co", matterId: m });
console.log("case records:", recs.length);
// tenant isolation
const other = await cf.listRecords({ companyId: "other-co", matterId: m });
console.log("other company records (should be 0):", other.length);
// outbox
const ob = new NeonOutboxStore(url);
const e1 = await ob.record({ companyId: "live-co", eventId: "live-e1", kind: "webhook", payload: { x: 1 } });
const e2 = await ob.record({ companyId: "live-co", eventId: "live-e1", kind: "webhook", payload: { x: 1 } });
console.log("outbox dedup (should be same):", e1 === e2);
const pending = await ob.listPending({ companyId: "live-co" });
console.log("pending count:", pending.length);
console.log("LIVE OK");
