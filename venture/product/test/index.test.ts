import { env, exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

function call(path: string) {
	return exports.default.fetch(new Request(`https://example.com${path}`));
}

it("health answers ok", async () => {
	const response = await call("/health");
	expect(response.status).toBe(200);
	expect(await response.text()).toBe("ok");
});

it("unknown route answers 404", async () => {
	const response = await call("/nope");
	expect(response.status).toBe(404);
});

it("the R2 receipts binding stores, reads and deletes bytes under a company prefix", async () => {
	const key = "company:test-r2/receipts/r2-check";
	const bytes = new Uint8Array([1, 2, 3, 4, 5]);
	await env.RECEIPTS.put(key, bytes);
	const got = await env.RECEIPTS.get(key);
	expect(got).not.toBeNull();
	expect(Array.from(new Uint8Array(await got!.arrayBuffer()))).toEqual([1, 2, 3, 4, 5]);
	await env.RECEIPTS.delete(key);
	expect(await env.RECEIPTS.get(key)).toBeNull();
});

// The Pi worker is tested from recorded model answers in test/worker-recorded.test.ts
// (no model key, deterministic). The approval HTTP routes are tested in
// test/approval-worker.test.ts against the Durable Object and the Neon dev branch.
