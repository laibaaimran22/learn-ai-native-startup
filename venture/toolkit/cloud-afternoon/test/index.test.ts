import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

function call(path: string, headers: Record<string, string> = {}) {
	return exports.default.fetch(new Request(`https://example.com${path}`, { headers }));
}

it("/hello answers", async () => {
	const response = await call("/hello");
	expect(response.status).toBe(200);
	expect(await response.text()).toBe("Hello from Ledger Desk toolkit");
});

it("keeps each company's counter in its own Durable Object", async () => {
	const run = Date.now().toString(36);
	const acme = `acme-${run}`;
	const beta = `beta-${run}`;

	const first = await (await call(`/count/${acme}`)).json<{ company: string; count: number }>();
	const second = await (await call(`/count/${acme}`)).json<{ company: string; count: number }>();
	const other = await (await call(`/count/${beta}`)).json<{ company: string; count: number }>();

	expect(first).toEqual({ company: acme, count: 1 });
	expect(second).toEqual({ company: acme, count: 2 });
	expect(other).toEqual({ company: beta, count: 1 });
});

it("a query as shop-a returns only shop-a's rows", async () => {
	const response = await call("/rows", { "x-company-id": "shop-a" });
	expect(response.status).toBe(200);
	const { rows } = await response.json<{ rows: Array<{ company_id: string; body: string }> }>();
	expect(rows.map((row) => row.company_id)).toEqual(["shop-a", "shop-a"]);
	expect(rows.map((row) => row.body)).toEqual(["card sale 3400", "cash sale 1200"]);
});

it("a query as shop-a that asks for shop-b's rows returns nothing", async () => {
	const response = await call("/rows?company=shop-b", { "x-company-id": "shop-a" });
	const { rows } = await response.json<{ rows: Array<{ company_id: string; body: string }> }>();
	expect(rows).toEqual([]);
});

it("a query as shop-b returns only shop-b's row", async () => {
	const response = await call("/rows", { "x-company-id": "shop-b" });
	expect(response.status).toBe(200);
	const { rows } = await response.json<{ rows: Array<{ company_id: string; body: string }> }>();
	expect(rows).toEqual([{ company_id: "shop-b", body: "bank loan 9000" }]);
});

it("a query with no company set returns nothing, not everything", async () => {
	const response = await call("/rows");
	const { rows } = await response.json<{ rows: Array<{ company_id: string; body: string }> }>();
	expect(rows).toEqual([]);
});

it("a query as a company with no rows returns nothing", async () => {
	const response = await call("/rows", { "x-company-id": "shop-c" });
	expect(response.status).toBe(200);
	const { rows } = await response.json<{ rows: Array<{ company_id: string; body: string }> }>();
	expect(rows).toEqual([]);
});

it("parallel counts for one company do not lose a number", async () => {
	const run = Date.now().toString(36);
	const name = `rush-${run}`;
	const counts = await Promise.all(
		Array.from({ length: 10 }, async () => {
			const response = await call(`/count/${name}`);
			return (await response.json<{ count: number }>()).count;
		}),
	);
	expect(counts.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

it("an unknown route answers 404", async () => {
	const response = await call("/nope");
	expect(response.status).toBe(404);
});
