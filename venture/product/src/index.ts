import { PiWorker } from "./pi-worker";
import { SdkWorker } from "./sdk-worker";
import { verifyApprovalLink } from "./dsor/approval";

export { PiWorker, SdkWorker };

function json(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "content-type": "application/json" },
	});
}

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname === "/health") {
			return new Response("ok");
		}
		if (url.pathname === "/pi" || url.pathname === "/sdk") {
			const prompt = url.searchParams.get("q") ?? "What is shop-a's supplies spend for 2026-11?";
			const companyId = url.searchParams.get("company") ?? "shop-a";
			const conversationId = url.searchParams.get("conv") ?? "default";
			const doName = `company:${companyId}:conversation:${conversationId}`;
			const exports = ctx.exports as any;
			const cls = url.pathname === "/pi" ? exports.PiWorker : exports.SdkWorker;
			const id = cls.idFromName(doName);
			const stub = cls.get(id);
			const answer = await stub.ask(prompt, companyId, conversationId);
			return new Response(answer);
		}

		// Signed approval link. The reviewer clicks approve or reject; a fast click finds the
		// saved approval, a second click gets "already_decided", and an expired link is refused.
		if (url.pathname === "/approve") {
			const id = url.searchParams.get("id") ?? "";
			const company = url.searchParams.get("company") ?? "";
			const conv = url.searchParams.get("conv") ?? "";
			const reviewer = url.searchParams.get("reviewer") ?? "";
			const exp = url.searchParams.get("exp") ?? "";
			const sig = url.searchParams.get("sig") ?? "";
			const decision = url.searchParams.get("decision") ?? "approve";
			if (decision !== "approve" && decision !== "reject") {
				return json({ error: "decision must be approve or reject" }, 400);
			}
			const secret = (env as { APPROVAL_SECRET?: string }).APPROVAL_SECRET || "approval-secret";
			const check = verifyApprovalLink({ id, companyId: company, conversationId: conv, reviewer, exp, sig }, secret);
			if (!check.valid) {
				return json({ error: check.reason }, check.reason === "expired" ? 410 : 403);
			}
			const exports = ctx.exports as any;
			const cls = exports.PiWorker;
			const stub = cls.get(cls.idFromName(`company:${company}:conversation:${conv}`));
			const note = url.searchParams.get("note") ?? undefined;
			const outcome = await stub.decideApproval(id, decision, note);
			const status = outcome === "expired" ? 410 : outcome === "not_found" ? 404 : 200;
			return json({ outcome }, status);
		}

		// Inspect the waiting approval (the object's state while it waits).
		if (url.pathname === "/approval") {
			const id = url.searchParams.get("id") ?? "";
			const company = url.searchParams.get("company") ?? "shop-a";
			const conv = url.searchParams.get("conv") ?? "default";
			const exports = ctx.exports as any;
			const cls = exports.PiWorker;
			const stub = cls.get(cls.idFromName(`company:${company}:conversation:${conv}`));
			const state = await stub.approvalState(id);
			return state ? json(state) : json({ error: "not_found" }, 404);
		}

		return new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler<Env>;
