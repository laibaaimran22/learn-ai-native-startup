import { describe, it, expect } from "vitest";
import { createHmac } from "node:crypto";
import { verifyWebhookSignature } from "../src/webhook";

describe("webhook", () => {
	const secret = "shh";
	const body = JSON.stringify({ amount: 100 });
	const ts = Math.floor(Date.now() / 1000).toString();
	const sig = createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");

	it("accepts a valid signature", () => {
		const r = verifyWebhookSignature({ body, timestamp: ts, signature: sig, secret });
		expect(r.valid).toBe(true);
	});

	it("refuses a bad signature", () => {
		const r = verifyWebhookSignature({ body, timestamp: ts, signature: "deadbeef", secret });
		expect(r.valid).toBe(false);
		expect(r.reason).toBe("bad_signature");
	});

	it("refuses a stale timestamp", () => {
		const old = (Math.floor(Date.now() / 1000) - 1000).toString();
		const s = createHmac("sha256", secret).update(`${old}.${body}`).digest("hex");
		const r = verifyWebhookSignature({ body, timestamp: old, signature: s, secret });
		expect(r.valid).toBe(false);
		expect(r.reason).toBe("stale");
	});

	it("refuses a bad timestamp", () => {
		const r = verifyWebhookSignature({ body, timestamp: "nope", signature: sig, secret });
		expect(r.valid).toBe(false);
		expect(r.reason).toBe("bad_timestamp");
	});
});
