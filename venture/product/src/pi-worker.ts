import { DurableObject } from "cloudflare:workers";
import { PiHarness } from "agents/harness/pi";
import { Lifecycle } from "agents/lifecycle";
import { Harness, createRegistry } from "@earendil-works/pi-durable";
import { createModels } from "@earendil-works/pi-ai/models";
import { createAI } from "agents/models/pi-ai";
import { obj, str } from "@earendil-works/pi-schema";

// Made-up records for the read-only tool.
const RECORDS: Record<string, { total: number; count: number }> = {
	"shop-a:2026-11": { total: 12000, count: 4 },
	"shop-b:2026-11": { total: 8000, count: 2 },
};

function createSuppliesRegistry() {
	const registry = createRegistry();
	registry.install({
		name: "supplies",
		sections: [{ key: "preamble", render: () => "You answer only the supplies-spend question for the signed-in shop. Use the get_supplies_spend tool.", tag: false }],
		tools: [
			{
				name: "get_supplies_spend",
				description: "Read-only: total supplies spend for a shop in a month (YYYY-MM).",
				parameters: obj({ shopId: str(), month: str() }),
				replay: "safe",
				async execute({ shopId, month }: { shopId: string; month: string }) {
					const r = RECORDS[`${shopId}:${month}`] ?? { total: 0, count: 0 };
					return { output: [{ type: "text", text: JSON.stringify({ total: r.total, count: r.count, currency: "PKR" }) }] };
				},
			},
		],
	});
	return registry;
}

export class PiWorker extends DurableObject<Env> {
	ai = createAI({ binding: this.env.AI });
	registry = createSuppliesRegistry();
	models = createModels();

	harness = new PiHarness({
		harness: ({ storage, context, instrument }) => {
			this.models.setProvider(this.ai.provider);
			return Harness.open(storage, instrument({ models: this.models, registry: this.registry }), context);
		},
		defaults: { model: this.ai("@cf/meta/llama-4-scout-17b-16e-instruct"), thinkingLevel: "low" },
	});

	lifecycle = Lifecycle.install(this).use(this.harness);

	async ask(prompt: string): Promise<string> {
		const r = await this.harness.prompt(prompt);
		return r.text ?? "";
	}
}

