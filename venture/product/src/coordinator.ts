// Coordinator: one Durable Object per worker. Holds the budget, a lock per company+period,
// and a stop switch that halts new work but lets a running step finish.
import { DurableObject } from "cloudflare:workers";

export type Lock = { companyId: string; period: string; holder: string; acquiredAt: number };

export class CoordinatorCore {
	budget = 60;
	spent = 0;
	reserved = 0;
	stopped = false;
	locks = new Map<string, Lock>();

	setBudget(n: number) { this.budget = n; }
	stop() { this.stopped = true; }
	resume() { this.stopped = false; }
	isStopped() { return this.stopped; }
	status() { return { budget: this.budget, spent: this.spent, reserved: this.reserved, free: this.budget - this.spent - this.reserved, stopped: this.stopped, locks: [...this.locks.values()] }; }

	acquireLock(companyId: string, period: string, holder: string): { ok: boolean; reason?: string; lock?: Lock } {
		if (this.stopped) return { ok: false, reason: "stopped" };
		const key = `${companyId}|${period}`;
		if (this.locks.has(key)) return { ok: false, reason: "locked" };
		const lock: Lock = { companyId, period, holder, acquiredAt: Date.now() };
		this.locks.set(key, lock);
		return { ok: true, lock };
	}
	releaseLock(companyId: string, period: string) { this.locks.delete(`${companyId}|${period}`); return { ok: true }; }
	reserve(amount: number): { ok: boolean; reason?: string; reserved?: number } {
		if (this.stopped) return { ok: false, reason: "stopped" };
		if (this.spent + this.reserved + amount > this.budget) return { ok: false, reason: "insufficient" };
		this.reserved += amount;
		return { ok: true, reserved: this.reserved };
	}
	settle(reserved: number, actual: number) {
		this.reserved = Math.max(0, this.reserved - reserved);
		this.spent += actual;
		return this.status();
	}
	refund(reserved: number) {
		this.reserved = Math.max(0, this.reserved - reserved);
		return this.status();
	}
}

export class Coordinator extends DurableObject {
	private core = new CoordinatorCore();

	constructor(ctx: DurableObjectState, env: any) {
		super(ctx, env);
		ctx.blockConcurrencyWhile(async () => {
			const stored = (await ctx.storage.get<any>("state")) ?? {};
			this.core.budget = stored.budget ?? this.core.budget;
			this.core.spent = stored.spent ?? 0;
			this.core.reserved = stored.reserved ?? 0;
			this.core.stopped = stored.stopped ?? false;
			const ls = (await ctx.storage.get<Lock[]>("locks")) ?? [];
			for (const l of ls) this.core.locks.set(`${l.companyId}|${l.period}`, l);
		});
	}

	private async persist() {
		await this.ctx.storage.put("state", { budget: this.core.budget, spent: this.core.spent, reserved: this.core.reserved, stopped: this.core.stopped });
		await this.ctx.storage.put("locks", [...this.core.locks.values()]);
	}

	async status() { return this.core.status(); }
	async setBudget(n: number) { this.core.setBudget(n); await this.persist(); return this.core.status(); }
	async stop() { this.core.stop(); await this.persist(); return this.core.status(); }
	async resume() { this.core.resume(); await this.persist(); return this.core.status(); }
	async isStopped() { return this.core.isStopped(); }
	async acquireLock(companyId: string, period: string, holder: string) { const r = this.core.acquireLock(companyId, period, holder); await this.persist(); return r; }
	async releaseLock(companyId: string, period: string) { const r = this.core.releaseLock(companyId, period); await this.persist(); return r; }
	async reserve(amount: number) { const r = this.core.reserve(amount); await this.persist(); return r; }
	async settle(reserved: number, actual: number) { const r = this.core.settle(reserved, actual); await this.persist(); return r; }
	async refund(reserved: number) { const r = this.core.refund(reserved); await this.persist(); return r; }
}
