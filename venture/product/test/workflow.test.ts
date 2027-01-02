import { describe, it, expect } from "vitest";
import { processId, matterKey, waitForReview, toDateString } from "../src/workflow";
import { MemoryCaseFileStore } from "../src/case-file";

describe("MonthlyClose workflow helpers", () => {
	it("processId is stable and built from company + month", () => {
		expect(processId("shop-a", "2026-11")).toBe("company-shop-a-close-2026-11");
		expect(processId("shop-a", "2026-11")).toBe(processId("shop-a", "2026-11"));
	});

	it("processId differs by company", () => {
		expect(processId("shop-a", "2026-11")).not.toBe(processId("shop-b", "2026-11"));
	});

	it("processId differs by month", () => {
		expect(processId("shop-a", "2026-11")).not.toBe(processId("shop-a", "2026-12"));
	});

	it("matterKey is stable per month (the company comes from the company_id column)", () => {
		expect(matterKey("shop-a", "2026-11")).toBe("monthly-close:2026-11");
	});

	it("processId never contains colons (Cloudflare rejects colons in instance ids)", () => {
		expect(processId("shop-a", "2026-11")).not.toContain(":");
	});

	it("toDateString turns a Neon Date into YYYY-MM-DD for SQL casts", () => {
		expect(toDateString(new Date("2027-03-04T00:00:00.000Z"))).toBe("2027-03-04");
		expect(toDateString("2027-03-04")).toBe("2027-03-04");
		expect(toDateString("2027-03-04T00:00:00.000Z")).toBe("2027-03-04");
	});
});

describe("review waits", () => {
	it("uses the event payload when the review answers", async () => {
		const seen: unknown[] = [];
		let timedOut = false;
		const r = await waitForReview<{ approved: boolean }>({
			wait: async () => ({ payload: { approved: true } }),
			onEvent: async (p) => { seen.push(p); },
			onTimeout: async () => { timedOut = true; },
		});
		expect(r).toEqual({ timedOut: false, payload: { approved: true } });
		expect(seen).toEqual([{ approved: true }]);
		expect(timedOut).toBe(false);
	});

	it("a review that never comes ends with a clear state in the case file", async () => {
		const store = new MemoryCaseFileStore();
		const matterId = await store.createMatter({ companyId: "co1", key: "monthly-close:2026-11" });
		let timedOut = false;
		const r = await waitForReview<unknown>({
			wait: async () => { throw new Error("timeout"); },
			onEvent: async () => {},
			onTimeout: async () => {
				timedOut = true;
				await store.appendRecord({
					companyId: "co1",
					matterId,
					kind: "claim",
					origin: "observed",
					validFrom: "2026-11-08T00:00:00Z",
					payload: { status: "owner_timed_out" },
					ksorVersions: [],
				});
			},
		});
		expect(r).toEqual({ timedOut: true, payload: null });
		expect(timedOut).toBe(true);
		const recs = await store.listRecords({ companyId: "co1", matterId });
		expect(recs).toHaveLength(1);
		expect(recs[0].kind).toBe("claim");
		expect(recs[0].payload).toEqual({ status: "owner_timed_out" });
	});
});
