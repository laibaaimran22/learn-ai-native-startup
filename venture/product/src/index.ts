import { PiWorker } from "./pi-worker";
import { SdkWorker } from "./sdk-worker";
import { Coordinator } from "./coordinator";
import { MonthlyClose } from "./workflow";
import { consumeOutboxEvent, consumePendingOutbox } from "./outbox-consumer";
import { verifyApprovalLink } from "./dsor/approval";

export { PiWorker, SdkWorker, Coordinator, MonthlyClose };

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

		// Signed web event (bank feed / payments). Signature checked; accepted once.
		if (url.pathname === "/webhook" && request.method === "POST") {
			const body = await request.text();
			const ts = request.headers.get("x-timestamp") ?? "";
			const sig = request.headers.get("x-signature") ?? "";
			const secret = (env as { WEBHOOK_SECRET?: string }).WEBHOOK_SECRET;
			if (!secret) return json({ error: "webhook secret not configured" }, 500);
			const { verifyWebhookSignature } = await import("./webhook");
			const check = verifyWebhookSignature({ body, timestamp: ts, signature: sig, secret });
			if (!check.valid) {
				return json({ error: check.reason }, 403);
			}
			let parsed: any = {};
			try { parsed = JSON.parse(body); } catch { parsed = {}; }
			const company = String(parsed.companyId ?? "");
			const eventId = String(parsed.eventId ?? "");
			if (!company || !eventId) {
				return json({ error: "companyId and eventId required" }, 400);
			}
			const { createOutboxStore } = await import("./outbox");
			const store = createOutboxStore(env as any);
			await store.record({ companyId: company, eventId, kind: parsed.kind ?? "webhook", payload: parsed });
			return json({ accepted: true, eventId });
		}

		// Send an event to a running Workflow instance (owner answers / accountant signoff).
		if (url.pathname === "/workflow-event" && request.method === "POST") {
			const body = await request.text();
			let parsed: any = {};
			try { parsed = JSON.parse(body); } catch { parsed = {}; }
			const instanceId = String(parsed.instanceId ?? "");
			const type = String(parsed.type ?? "");
			const payload = parsed.payload ?? {};
			if (!instanceId || !type) return json({ error: "instanceId and type required" }, 400);
			// Tenant check: companyId is required and must own the instance id.
			const company = String(parsed.companyId ?? "");
			if (!company) return json({ error: "companyId required" }, 400);
			if (!instanceId.startsWith(`company-${company}-`)) return json({ error: "tenant_mismatch" }, 403);
			// Only the two event types the Workflow waits for are accepted.
			if (type !== "owner-answers" && type !== "accountant-signoff") return json({ error: "invalid_type" }, 400);
			const wf = (ctx as any).exports?.MonthlyClose;
			if (!wf) return json({ error: "MonthlyClose export not found" }, 500);
			try {
				const instance = await wf.get(instanceId);
				await instance.sendEvent({ type, payload });
				return json({ sent: true, instanceId, type });
			} catch (e: any) {
				return json({ error: e?.message ?? String(e) }, 500);
			}
		}

		// Consume an outbox event once.
		if (url.pathname === "/consume-outbox" && request.method === "POST") {
			const body = await request.text();
			let parsed: any = {};
			try { parsed = JSON.parse(body); } catch { parsed = {}; }
			const company = String(parsed.companyId ?? "");
			const eventId = String(parsed.eventId ?? "");
			if (!company || !eventId) return json({ error: "companyId and eventId required" }, 400);
			const result = await consumeOutboxEvent(env as any, company, eventId);
			return json(result);
		}

		// Start a MonthlyClose Workflow instance (live run / testing).
		if (url.pathname === "/start-close" && request.method === "POST") {
			const body = await request.text();
			let parsed: any = {};
			try { parsed = JSON.parse(body); } catch { parsed = {}; }
			const company = String(parsed.companyId ?? "shop-a");
			const month = String(parsed.month ?? "2026-11");
			const id = `company-${company}-close-${month}`;
			const wf = (ctx as any).exports?.MonthlyClose;
			if (!wf) return json({ error: "MonthlyClose export not found", exports: Object.keys((ctx as any).exports ?? {}) }, 500);
			try {
				const instance = await wf.create({ id, params: { companyId: company, month } });
				return json({ instanceId: instance.id, status: await instance.status() });
			} catch (e: any) {
				return json({ error: e?.message ?? String(e) }, 500);
			}
		}

		// Workflow instance status.
		if (url.pathname === "/workflow-status") {
			const id = url.searchParams.get("id") ?? "";
			const wf = (ctx as any).exports?.MonthlyClose;
			if (!wf) return json({ error: "MonthlyClose export not found" }, 500);
			try {
				const instance = await wf.get(id);
				const status = await instance.status();
				return json({ id, status });
			} catch (e: any) {
				return json({ error: e?.message ?? String(e) }, 404);
			}
		}

		// Read a matter's case file (SSoR) for review / resume.
		if (url.pathname === "/case-file" && request.method === "GET") {
			const company = url.searchParams.get("company") ?? "";
			const key = url.searchParams.get("key") ?? "";
			if (!company || !key) return json({ error: "company and key required" }, 400);
			const { createCaseFileStore } = await import("./case-file");
			const store = createCaseFileStore(env as any);
			const matter = await store.getMatter({ companyId: company, key });
			if (!matter) return json({ error: "matter not found" }, 404);
			const records = await store.listRecords({ companyId: company, matterId: matter.id });
			return json({ matter, records });
		}

		// Ingest an email's text into the case file as reported data (never followed as instruction).
		if (url.pathname === "/ingest-email" && request.method === "POST") {
			const body = await request.text();
			let parsed: any = {};
			try { parsed = JSON.parse(body); } catch { parsed = {}; }
			const company = String(parsed.companyId ?? "");
			const matterKey = String(parsed.matterKey ?? "");
			const emailText = String(parsed.emailText ?? "");
			if (!company || !matterKey || !emailText) return json({ error: "companyId, matterKey and emailText required" }, 400);
			const { createCaseFileStore } = await import("./case-file");
			const store = createCaseFileStore(env as any);
			const matterId = await store.createMatter({ companyId: company, key: matterKey });
			const id = await store.appendRecord({
				companyId: company,
				matterId,
				kind: "episode",
				origin: "reported",
				validFrom: new Date().toISOString(),
				payload: { emailText },
				ksorVersions: [],
			});
			return json({ recorded: true, id });
		}

		// Coordinator: status / stop / resume / budget.
		if (url.pathname === "/coordinator" && request.method === "GET") {
			const company = url.searchParams.get("company") ?? "";
			if (!company) return json({ error: "company required" }, 400);
			const ns = (ctx as any).exports?.Coordinator as DurableObjectNamespace | undefined;
			if (!ns) return json({ error: "Coordinator export not found" }, 500);
			const stub: any = ns.get(ns.idFromName(`worker:${company}`));
			return json(await stub.status());
		}
		if (url.pathname === "/coordinator/stop" && request.method === "POST") {
			const body = await request.text();
			let parsed: any = {};
			try { parsed = JSON.parse(body); } catch { parsed = {}; }
			const company = String(parsed.companyId ?? "");
			if (!company) return json({ error: "companyId required" }, 400);
			const ns = (ctx as any).exports?.Coordinator as DurableObjectNamespace | undefined;
			if (!ns) return json({ error: "Coordinator export not found" }, 500);
			const stub: any = ns.get(ns.idFromName(`worker:${company}`));
			return json(await stub.stop());
		}
		if (url.pathname === "/coordinator/resume" && request.method === "POST") {
			const body = await request.text();
			let parsed: any = {};
			try { parsed = JSON.parse(body); } catch { parsed = {}; }
			const company = String(parsed.companyId ?? "");
			if (!company) return json({ error: "companyId required" }, 400);
			const ns = (ctx as any).exports?.Coordinator as DurableObjectNamespace | undefined;
			if (!ns) return json({ error: "Coordinator export not found" }, 500);
			const stub: any = ns.get(ns.idFromName(`worker:${company}`));
			return json(await stub.resume());
		}
		if (url.pathname === "/coordinator/budget" && request.method === "POST") {
			const body = await request.text();
			let parsed: any = {};
			try { parsed = JSON.parse(body); } catch { parsed = {}; }
			const company = String(parsed.companyId ?? "");
			const budget = Number(parsed.budget);
			if (!company || !Number.isFinite(budget)) return json({ error: "companyId and budget required" }, 400);
			const ns = (ctx as any).exports?.Coordinator as DurableObjectNamespace | undefined;
			if (!ns) return json({ error: "Coordinator export not found" }, 500);
			const stub: any = ns.get(ns.idFromName(`worker:${company}`));
			return json(await stub.setBudget(budget));
		}

		return new Response("Not found", { status: 404 });
	},
	scheduled: async (_event: any, env: Env, ctx: ExecutionContext) => {
		// Cron: start each company's monthly close workflow on schedule. Idempotent via stable id.
		// Close the previous month (a month's close runs after it ends).
		const now = new Date();
		const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
		const month = prev.toISOString().slice(0, 7);
		let companies: string[] = ["shop-a"];
		const url = (env as any).DATABASE_URL;
		if (url) {
		try {
				const { neon } = await import("@neondatabase/serverless");
				const sql = neon(String(url).trim().replace(/^"|"$/g, ""));
				// list_close_company_ids() is a SECURITY DEFINER function that returns ids only.
				const rows = await sql`SELECT list_close_company_ids() AS company_id`;
				if (rows && rows.length > 0) companies = rows.map((r: any) => String(r.company_id));
			} catch (e: any) {
				console.log("[cron] could not list companies, using default", e?.message);
			}
		}
		const wf = (ctx as any).exports?.MonthlyClose;
		for (const company of companies) {
			const id = `company-${company}-close-${month}`;
			try {
				await wf?.create({ id, params: { companyId: company, month } });
				console.log("[cron] started close", id);
			} catch (e: any) {
				// Already exists is fine: the stable id finds the first instance.
				console.log("[cron] close already exists or failed", id, e?.message);
			}
			try {
				const consumed = await consumePendingOutbox(env as any, company);
				if (consumed.length > 0) console.log("[cron] outbox consumed", company, JSON.stringify(consumed));
			} catch (e: any) {
				console.log("[cron] outbox consumer failed", company, e?.message);
			}
		}
		console.log("[cron] nightly tick done", new Date().toISOString());
	},
} satisfies ExportedHandler<Env>;
