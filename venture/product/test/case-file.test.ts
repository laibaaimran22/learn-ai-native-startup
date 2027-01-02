import { describe, it, expect } from "vitest";
import { MemoryCaseFileStore, ORIGINS } from "../src/case-file";

describe("case file (SSoR)", () => {
	it("creates a matter once per company+key", async () => {
		const store = new MemoryCaseFileStore();
		const a = await store.createMatter({ companyId: "c1", key: "shop-a|2026-11" });
		const b = await store.createMatter({ companyId: "c1", key: "shop-a|2026-11" });
		expect(a).toBe(b);
	});

	it("records origin and two times, never edits", async () => {
		const store = new MemoryCaseFileStore();
		const m = await store.createMatter({ companyId: "c1", key: "k" });
		const id = await store.appendRecord({ companyId: "c1", matterId: m, kind: "claim", origin: "reported", validFrom: "2026-11-03T00:00:00Z", payload: { text: "leak since 3 May" } });
		const recs = await store.listRecords({ companyId: "c1", matterId: m });
		expect(recs).toHaveLength(1);
		expect(recs[0].id).toBe(id);
		expect(recs[0].origin).toBe("reported");
		expect(recs[0].validFrom).toBe("2026-11-03T00:00:00.000Z");
		expect(recs[0].recordedAt).toBeTruthy();
	});

	it("a correction supersedes instead of editing", async () => {
		const store = new MemoryCaseFileStore();
		const m = await store.createMatter({ companyId: "c1", key: "k" });
		const first = await store.appendRecord({ companyId: "c1", matterId: m, kind: "claim", origin: "reported", validFrom: "2026-11-03T00:00:00Z", payload: { leak: "3 May" } });
		const second = await store.appendRecord({ companyId: "c1", matterId: m, kind: "claim", origin: "observed", validFrom: "2026-10-20T00:00:00Z", payload: { leak: "20 Apr" }, supersedes: first });
		const recs = await store.listRecords({ companyId: "c1", matterId: m });
		expect(recs).toHaveLength(2);
		expect(recs[1].supersedes).toBe(first);
		// original stays readable
		expect(recs[0].payload).toEqual({ leak: "3 May" });
	});

	it("records a decision with ksor versions before acting", async () => {
		const store = new MemoryCaseFileStore();
		const m = await store.createMatter({ companyId: "c1", key: "k" });
		const id = await store.appendRecord({ companyId: "c1", matterId: m, kind: "decision", origin: "inferred", validFrom: new Date().toISOString(), payload: { action: "post" }, ksorVersions: ["04-receipt-required@vbb95a42b6182"], evidenceId: crypto.randomUUID() });
		const recs = await store.listRecords({ companyId: "c1", matterId: m });
		expect(recs[0].ksorVersions).toEqual(["04-receipt-required@vbb95a42b6182"]);
		expect(recs[0].evidenceId).toBeTruthy();
	});

	it("tenant isolation: another company sees nothing", async () => {
		const store = new MemoryCaseFileStore();
		const m = await store.createMatter({ companyId: "c1", key: "k" });
		await store.appendRecord({ companyId: "c1", matterId: m, kind: "episode", origin: "observed", validFrom: new Date().toISOString(), payload: { x: 1 } });
		const other = await store.getMatter({ companyId: "c2", key: "k" });
		expect(other).toBeNull();
		const recs = await store.listRecords({ companyId: "c2", matterId: m });
		expect(recs).toHaveLength(0);
	});

	it("origins are only the four server values", () => {
		expect(ORIGINS).toEqual(["observed", "confirmed", "reported", "inferred"]);
	});
});
