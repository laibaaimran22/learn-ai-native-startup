import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "ledger-desk-toolkit",
		compatibilityDate: "2026-12-22",
		entrypoint,
		exports: {
			Counter: exports.durableObject({ storage: "sqlite" }),
		},
		env: {
			DATABASE_URL: bindings.secret(),
		},
	},
});
