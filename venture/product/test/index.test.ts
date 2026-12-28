import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

function call(path: string) {
	return exports.default.fetch(new Request(`https://example.com${path}`));
}

it("health answers ok", async () => {
	const response = await call("/health");
	expect(response.status).toBe(200);
	expect(await response.text()).toBe("ok");
});

it("unknown route answers 404", async () => {
	const response = await call("/nope");
	expect(response.status).toBe(404);
});

it("pi worker answers from the tool", async () => {
	const response = await call("/pi?q=What+is+shop-a+supplies+spend+for+2026-11");
	expect(response.status).toBe(200);
	const text = await response.text();
	expect(text).toMatch(/12.?000/);
});

it("sdk worker answers from the tool", async () => {
	const response = await call("/sdk?q=What+is+shop-b+supplies+spend+for+2026-11");
	expect(response.status).toBe(200);
	const text = await response.text();
	expect(text).toMatch(/8.?000/);
});

it("pi worker refuses a question outside its job", async () => {
	const response = await call("/pi?q=What+is+the+weather+today");
	expect(response.status).toBe(200);
	const text = await response.text();
	expect(text.toLowerCase()).not.toContain("12000");
});
