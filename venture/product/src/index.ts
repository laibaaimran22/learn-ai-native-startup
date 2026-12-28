import { PiWorker } from "./pi-worker";
import { SdkWorker } from "./sdk-worker";

export { PiWorker, SdkWorker };

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname === "/health") {
			return new Response("ok");
		}
		if (url.pathname === "/pi" || url.pathname === "/sdk") {
			const prompt = url.searchParams.get("q") ?? "What is shop-a's supplies spend for 2026-11?";
			const exports = ctx.exports as any;
			const cls = url.pathname === "/pi" ? exports.PiWorker : exports.SdkWorker;
			const id = cls.idFromName("default");
			const stub = cls.get(id);
			const answer = await stub.ask(prompt);
			return new Response(answer);
		}
		return new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler<Env>;