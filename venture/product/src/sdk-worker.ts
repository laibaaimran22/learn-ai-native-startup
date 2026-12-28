import { DurableObject } from "cloudflare:workers";
import { Agent, run, tool } from "@openai/agents";
import { OpenAIProvider } from "@openai/agents-openai";
import { z } from "zod";

const RECORDS: Record<string, { total: number; count: number }> = {
	"shop-a:2026-11": { total: 12000, count: 4 },
	"shop-b:2026-11": { total: 8000, count: 2 },
};

const suppliesTool = tool({
	name: "get_supplies_spend",
	description: "Read-only: total supplies spend for a shop in a month (YYYY-MM).",
	parameters: z.object({ shopId: z.string(), month: z.string() }),
	async execute({ shopId, month }: { shopId: string; month: string }) {
		const r = RECORDS[`${shopId}:${month}`] ?? { total: 0, count: 0 };
		return JSON.stringify({ total: r.total, count: r.count, currency: "PKR" });
	},
});

export class SdkWorker extends DurableObject<Env> {
	async ask(prompt: string): Promise<string> {
		const provider = new OpenAIProvider({
			apiKey: this.env.GROQ_API_KEY,
			baseURL: "https://api.groq.com/openai/v1",
		});
		const agent = new Agent({
			name: "supplies",
			instructions: "You answer only the supplies-spend question. Use get_supplies_spend. Made-up data only.",
			model: await provider.getModel("openai/gpt-oss-120b"),
			tools: [suppliesTool],
		});
		const result = await run(agent, prompt);
		return String(result.finalOutput ?? "");
	}
}