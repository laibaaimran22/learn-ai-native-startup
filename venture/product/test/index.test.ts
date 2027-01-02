import { exports } from "cloudflare:workers";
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

// R2 is not enabled in this account (free tier needs a payment method on file; "no card" constraint).
// Receipts are kept as hash evidence in Neon (documents table); code handles an absent RECEIPTS binding.
// The R2 round-trip is no longer tested here because the binding is not declared in cloudflare.config.ts.
// The Pi worker is tested from recorded model answers in test/worker-recorded.test.ts
// (no model key, deterministic). The approval HTTP routes are tested in
// test/approval-worker.test.ts against the Durable Object and the Neon dev branch.

it("/workflow-event requires instanceId and type", async () => {
	const r = await exports.default.fetch(new Request("https://example.com/workflow-event", { method: "POST", body: JSON.stringify({}) }));
	expect(r.status).toBe(400);
});

it("/workflow-event rejects tenant mismatch", async () => {
	const r = await exports.default.fetch(new Request("https://example.com/workflow-event", { method: "POST", body: JSON.stringify({ instanceId: "company-shop-b-close-2026-11", companyId: "shop-a", type: "owner-answers" }) }));
	expect(r.status).toBe(403);
});

it("/consume-outbox requires companyId and eventId", async () => {
	const r = await exports.default.fetch(new Request("https://example.com/consume-outbox", { method: "POST", body: JSON.stringify({}) }));
	expect(r.status).toBe(400);
});

it("/case-file requires company and key", async () => {
	const r = await exports.default.fetch(new Request("https://example.com/case-file"));
	expect(r.status).toBe(400);
});

it("/ingest-email requires companyId, matterKey and emailText", async () => {
	const r = await exports.default.fetch(new Request("https://example.com/ingest-email", { method: "POST", body: JSON.stringify({}) }));
	expect(r.status).toBe(400);
});

it("/coordinator requires company", async () => {
	const r = await exports.default.fetch(new Request("https://example.com/coordinator"));
	expect(r.status).toBe(400);
});

it("/workflow-event rejects unknown event type", async () => {
	const r = await exports.default.fetch(new Request("https://example.com/workflow-event", { method: "POST", body: JSON.stringify({ instanceId: "company-shop-a-close-2026-11", companyId: "shop-a", type: "evil" }) }));
	expect(r.status).toBe(400);
});

it("/workflow-event requires companyId", async () => {
	const r = await exports.default.fetch(new Request("https://example.com/workflow-event", { method: "POST", body: JSON.stringify({ instanceId: "company-shop-a-close-2026-11", type: "owner-answers" }) }));
	expect(r.status).toBe(400);
});

it("/webhook refuses an unsigned event", async () => {
	const r = await exports.default.fetch(new Request("https://example.com/webhook", { method: "POST", body: JSON.stringify({ companyId: "shop-a", eventId: "e1" }) }));
	// Fail closed: 500 when WEBHOOK_SECRET is not configured, 403 when it is and the signature is missing.
	expect([500, 403]).toContain(r.status);
});
