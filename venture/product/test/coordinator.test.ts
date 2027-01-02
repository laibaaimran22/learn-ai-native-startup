import { describe, it, expect } from "vitest";
import { CoordinatorCore } from "../src/coordinator";

describe("coordinator", () => {
	it("stop switch halts new work but a running step can finish", () => {
		const c = new CoordinatorCore();
		expect(c.isStopped()).toBe(false);
		c.stop();
		expect(c.isStopped()).toBe(true);
		expect(c.acquireLock("co1", "2026-11", "w").ok).toBe(false);
		expect(c.acquireLock("co1", "2026-11", "w").reason).toBe("stopped");
		expect(c.reserve(5).ok).toBe(false);
		c.resume();
		expect(c.isStopped()).toBe(false);
		expect(c.acquireLock("co1", "2026-11", "w").ok).toBe(true);
	});

	it("lock per company+period", () => {
		const c = new CoordinatorCore();
		expect(c.acquireLock("co1", "2026-11", "w1").ok).toBe(true);
		const second = c.acquireLock("co1", "2026-11", "w2");
		expect(second.ok).toBe(false);
		expect(second.reason).toBe("locked");
		expect(c.acquireLock("co1", "2026-12", "w1").ok).toBe(true);
		expect(c.acquireLock("co2", "2026-11", "w1").ok).toBe(true);
	});

	it("budget reserve and settle", () => {
		const c = new CoordinatorCore();
		c.setBudget(60);
		expect(c.reserve(8).ok).toBe(true);
		expect(c.settle(8, 6).free).toBe(54); // 60-6
	});

	it("tenant isolation: lock for one company does not block another", () => {
		const c = new CoordinatorCore();
		c.acquireLock("co1", "2026-11", "w1");
		expect(c.acquireLock("co2", "2026-11", "w1").ok).toBe(true);
	});
});
