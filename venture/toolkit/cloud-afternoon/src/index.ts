import { DurableObject, env } from "cloudflare:workers";
import { neon } from "@neondatabase/serverless";

// One counter object per company. The name passed to idFromName decides
// whose state the object holds: "company:shop-a" and "company:shop-b" are
// two different objects with two different counts.
export class Counter extends DurableObject {
	async increment(): Promise<number> {
		// Read and write in one transaction, so a read-modify-write can never
		// interleave with another request for the same company.
		return this.ctx.storage.transaction(async (txn) => {
			const current = (await txn.get<number>("count")) ?? 0;
			const next = current + 1;
			await txn.put("count", next);
			return next;
		});
	}
}

export default {
	async fetch(request, _env, ctx) {
		const url = new URL(request.url);

		if (url.pathname === "/hello") {
			return new Response("Hello from Ledger Desk toolkit");
		}

		const countMatch = url.pathname.match(/^\/count\/([A-Za-z0-9-]+)$/);
		if (countMatch) {
			const company = countMatch[1];
			const id = ctx.exports.Counter.idFromName(`company:${company}`);
			const stub = ctx.exports.Counter.get(id);
			const count = await stub.increment();
			return Response.json({ company, count });
		}

		if (url.pathname === "/rows") {
			// Toolkit only: the company comes from a test header. From step 20 on
			// the company always comes from the signed-in user.
			const company = request.headers.get("x-company-id") ?? "";
			const askedFor = url.searchParams.get("company");
			const sql = neon(env.DATABASE_URL);

			// set_config(..., true) is local to this transaction, so one request's
			// company can never leak into the next request on the same connection.
			const queries = [
				sql`select set_config('app.company_id', ${company}, true)`,
				askedFor
					? sql`select company_id, body from notes where company_id = ${askedFor} order by body`
					: sql`select company_id, body from notes order by body`,
			];
			const [, rows] = await sql.transaction(queries);
			return Response.json({ rows });
		}

		return new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler<Env>;
