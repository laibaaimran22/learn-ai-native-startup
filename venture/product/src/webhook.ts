// Signed web event: verify an HMAC signature over the body + timestamp, with a replay window.
import { createHmac, timingSafeEqual } from "node:crypto";

export type WebhookCheck = { valid: boolean; reason?: string };

export function verifyWebhookSignature(input: { body: string; timestamp: string; signature: string; secret: string; toleranceSeconds?: number }): WebhookCheck {
	const { body, timestamp, signature, secret, toleranceSeconds = 300 } = input;
	const ts = Number(timestamp);
	if (!Number.isFinite(ts)) return { valid: false, reason: "bad_timestamp" };
	const now = Math.floor(Date.now() / 1000);
	if (Math.abs(now - ts) > toleranceSeconds) return { valid: false, reason: "stale" };
	const expected = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
	let ok = false;
	try {
		ok = timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(signature, "hex"));
	} catch {
		ok = false;
	}
	if (!ok) return { valid: false, reason: "bad_signature" };
	return { valid: true };
}
