import { bindings, defineConfig, exports, triggers } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "ledger-desk-product",
		compatibilityDate: "2026-12-28",
		triggers: [triggers.scheduled({ schedule: "0 2 * * *" })],
		entrypoint,
		exports: {
			PiWorker: exports.durableObject({ storage: "sqlite" }),
			SdkWorker: exports.durableObject({ storage: "sqlite" }),

			Coordinator: exports.durableObject({ storage: "sqlite" }),
			MonthlyClose: exports.workflow({ name: "monthly-close" }),
		},
		env: {
			DATABASE_URL: bindings.secret(),
			GROQ_API_KEY: bindings.secret(),
			RESEND_API_KEY: bindings.secret(),
			APPROVAL_EMAIL_FROM: bindings.secret(),
			APPROVAL_REVIEWER_EMAIL: bindings.secret(),
			WEBHOOK_SECRET: bindings.secret(),
			AI: bindings.ai({ dev: { remote: true } }),
			// R2 requires a payment method on file even for the free tier; the "no card" constraint means receipts are kept as hash evidence in Neon (documents table) instead of R2 bytes. Code handles an absent RECEIPTS binding gracefully (if (bucket)).
		},
	},
});
