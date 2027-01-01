// Live Workers AI receipt reading (image and scanned PDF). No model key is hard-coded:
// the test uses the project's Cloudflare binding (AI: remote in cloudflare.config.ts).
import { env } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";
import fixture from "./fixtures/receipt-metro-flour.json";
import { makeVisionReader, readReceipt } from "../src/receipt";

function bytes(b64: string): Uint8Array {
	return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

it("live Workers AI reads a receipt image through the production reader", async () => {
	const reader = makeVisionReader(env.AI);
	const result = await readReceipt({ bytes: bytes(fixture.base64), mimeType: fixture.mimeType }, reader);
	expect(result.readable).toBe(true);
	if (!result.readable) return;
	expect(result.source).toBe("image");
	expect(result.fields.supplier).toMatch(/metro/i);
	expect(result.fields.date).toBe("2026-11-15");
	expect(result.fields.amount).toBe("4250");
	expect(result.fields.currency).toBe("PKR");
	expect(result.fields.tax).toBe("250");
}, 180000);

it("live Workers AI reads a scanned PDF (no text layer) by its embedded image", async () => {
	const reader = makeVisionReader(env.AI);
	const result = await readReceipt({ bytes: bytes(fixture.scanPdfBase64), mimeType: "application/pdf" }, reader);
	expect(result.readable).toBe(true);
	if (!result.readable) return;
	expect(result.source).toBe("pdf");
	expect(result.fields.supplier).toMatch(/metro/i);
	expect(result.fields.date).toBe("2026-11-15");
	expect(result.fields.amount).toBe("4250");
	expect(result.fields.currency).toBe("PKR");
}, 180000);
