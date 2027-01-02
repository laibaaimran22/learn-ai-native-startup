import { describe, it, expect } from "vitest";
import { MemoryOutboxStore, consumeOnce } from "../src/outbox";

describe("outbox", () => {
	it("records an event once even when called twice", async () => {
		const store = new MemoryOutboxStore();
		const a = await store.record({ companyId: "c1", eventId: "e1", kind: "webhook", payload: { x: 1 } });
		const b = await store.record({ companyId: "c1", eventId: "e1", kind: "webhook", payload: { x: 1 } });
		expect(a).toBe(b);
		const pending = await store.listPending({ companyId: "c1" });
		expect(pending).toHaveLength(1);
	});

	it("accepts an event once", async () => {
		const store = new MemoryOutboxStore();
		await store.record({ companyId: "c1", eventId: "e1", kind: "webhook", payload: {} });
		let calls = 0;
		const r1 = await consumeOnce(store, "c1", "e1", async () => { calls++; });
		const r2 = await consumeOnce(store, "c1", "e1", async () => { calls++; });
		expect(r1.accepted).toBe(true);
		expect(r2.accepted).toBe(false);
		expect(calls).toBe(1);
	});

	it("does not accept an unknown event", async () => {
		const store = new MemoryOutboxStore();
		let calls = 0;
		const r = await consumeOnce(store, "c1", "missing", async () => { calls++; });
		expect(r.accepted).toBe(false);
		expect(calls).toBe(0);
	});

	it("two consumers at the same time accept the event once", async () => {
		const store = new MemoryOutboxStore();
		await store.record({ companyId: "c1", eventId: "e1", kind: "webhook", payload: {} });
		let calls = 0;
		const handler = async () => { calls++; };
		const [a, b] = await Promise.all([
			consumeOnce(store, "c1", "e1", handler),
			consumeOnce(store, "c1", "e1", handler),
		]);
		expect([a.accepted, b.accepted].filter(Boolean)).toHaveLength(1);
		expect(calls).toBe(1);
	});

	it("a failed handler releases the claim so the event can run again", async () => {
		const store = new MemoryOutboxStore();
		await store.record({ companyId: "c1", eventId: "e1", kind: "webhook", payload: {} });
		await expect(consumeOnce(store, "c1", "e1", async () => { throw new Error("boom"); })).rejects.toThrow("boom");
		let calls = 0;
		const r = await consumeOnce(store, "c1", "e1", async () => { calls++; });
		expect(r.accepted).toBe(true);
		expect(calls).toBe(1);
	});

	it("tenant isolation: an event for one company does not match another", async () => {
		const store = new MemoryOutboxStore();
		await store.record({ companyId: "c1", eventId: "e1", kind: "webhook", payload: {} });
		const ev = await store.get({ companyId: "c2", eventId: "e1" });
		expect(ev).toBeNull();
	});
});
