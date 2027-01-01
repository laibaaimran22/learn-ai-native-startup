import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "ledger-desk-product",
		compatibilityDate: "2026-12-28",
		entrypoint,
		exports: {
			PiWorker: exports.durableObject({ storage: "sqlite" }),
			SdkWorker: exports.durableObject({ storage: "sqlite" }),
		},
		env: {
			DATABASE_URL: bindings.secret(),
			GROQ_API_KEY: bindings.secret(),
			RESEND_API_KEY: bindings.secret(),
			APPROVAL_EMAIL_FROM: bindings.secret(),
			APPROVAL_REVIEWER_EMAIL: bindings.secret(),
			AI: bindings.ai({ dev: { remote: true } }),
			RECEIPTS: bindings.r2({ name: "ledger-desk-receipts" }),
		},
	},
});
