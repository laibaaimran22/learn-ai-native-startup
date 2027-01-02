import { describe, it, expect } from "vitest";
import { MemoryOutboxStore } from "../src/outbox";
import { MemoryCaseFileStore } from "../src/case-file";
import { consumeOutboxEvent, consumePendingOutbox } from "../src/outbox-consumer";

describe("outbox consumer", () => {
	it("consumes close.delivered once and records it in the case file", async () => {
		const outbox = new MemoryOutboxStore();
		const caseFile = new MemoryCaseFileStore();
		await outbox.record({
			companyId: "co1",
			eventId: "close.delivered:2026-11",
			kind: "close.delivered",
			payload: { companyId: "co1", month: "2026-11", matched: 2, posted: 2, exceptions: 1 },
		});
		const r1 = await consumeOutboxEvent({}, "co1", "close.delivered:2026-11", { outbox, caseFile });
		const r2 = await consumeOutboxEvent({}, "co1", "close.delivered:2026-11", { outbox, caseFile });
		expect(r1.accepted).toBe(true);
		expect(r2.accepted).toBe(false);
		const matter = await caseFile.getMatter({ companyId: "co1", key: "monthly-close:2026-11" });
		expect(matter).not.toBeNull();
		const recs = await caseFile.listRecords({ companyId: "co1", matterId: matter!.id });
		expect(recs).toHaveLength(1);
		expect(recs[0].origin).toBe("observed");
		expect(recs[0].payload).toEqual({ consumedEventId: "close.delivered:2026-11", kind: "close.delivered" });
	});

	it("tenant isolation: another company cannot consume the event or see the case file", async () => {
		const outbox = new MemoryOutboxStore();
		const caseFile = new MemoryCaseFileStore();
		await outbox.record({
			companyId: "co1",
			eventId: "close.delivered:2026-11",
			kind: "close.delivered",
			payload: { companyId: "co1", month: "2026-11" },
		});
		const r = await consumeOutboxEvent({}, "co2", "close.delivered:2026-11", { outbox, caseFile });
		expect(r.accepted).toBe(false);
		const matter = await caseFile.getMatter({ companyId: "co2", key: "monthly-close:2026-11" });
		expect(matter).toBeNull();
	});

	it("lists and consumes pending events for one company", async () => {
		const outbox = new MemoryOutboxStore();
		const caseFile = new MemoryCaseFileStore();
		await outbox.record({ companyId: "co1", eventId: "close.delivered:2026-11", kind: "close.delivered", payload: { month: "2026-11" } });
		await outbox.record({ companyId: "co1", eventId: "webhook:e1", kind: "webhook", payload: {} });
		await outbox.record({ companyId: "co2", eventId: "close.delivered:2026-11", kind: "close.delivered", payload: { month: "2026-11" } });
		const results = await consumePendingOutbox({}, "co1", { outbox, caseFile });
		expect(results).toHaveLength(2);
		expect(results.every((r) => r.accepted)).toBe(true);
		expect(await outbox.listPending({ companyId: "co1" })).toHaveLength(0);
		// the other company's event is untouched
		expect(await outbox.listPending({ companyId: "co2" })).toHaveLength(1);
		const matter = await caseFile.getMatter({ companyId: "co2", key: "monthly-close:2026-11" });
		expect(matter).toBeNull();
	});
});
