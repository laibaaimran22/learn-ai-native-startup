// Hard tests for the approval link through the Durable Object and HTTP routes (no model call).
import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

function call(path: string) {
	return exports.default.fetch(new Request(`https://example.com${path}`));
}

async function startApproval(conv: string, expiryHours = 24) {
	const cls = (exports as any).PiWorker;
	const stub = cls.get(cls.idFromName(`company:company-a:conversation:${conv}`));
	const approval = await stub.startApproval({
		reviewer: "accountant",
		reviewerEmail: "reviewer@example.com",
		summary: "Expense 9000 PKR at Big Supplier",
		expiryHours,
		companyId: "company-a",
		conversationId: conv,
	});
	return { stub, approval, q: new URL(approval.link).searchParams };
}

it("approval: saved as waiting, link approves, state shows approved", async () => {
	const { approval, q } = await startApproval("conv-approve");
	expect(approval.status).toBe("pending");

	// Object state while it waits.
	const stateRes = await call(`/approval?id=${approval.id}&company=company-a&conv=conv-approve`);
	expect(stateRes.status).toBe(200);
	const state = (await stateRes.json()) as any;
	expect(state.status).toBe("pending");
	expect(state.reviewer).toBe("accountant");
	expect(state.reviewerEmail).toBe("reviewer@example.com");

	// Reviewer clicks approve through the signed link.
	const approveRes = await call(`/approve?${q.toString()}&decision=approve`);
	expect(approveRes.status).toBe(200);
	expect(((await approveRes.json()) as any).outcome).toBe("approved");

	const afterRes = await call(`/approval?id=${approval.id}&company=company-a&conv=conv-approve`);
	expect(((await afterRes.json()) as any).status).toBe("approved");
});

it("approval: reject stops cleanly", async () => {
	const { approval, q } = await startApproval("conv-reject");
	const res = await call(`/approve?${q.toString()}&decision=reject`);
	expect(res.status).toBe(200);
	expect(((await res.json()) as any).outcome).toBe("rejected");
	const stateRes = await call(`/approval?id=${approval.id}&company=company-a&conv=conv-reject`);
	expect(((await stateRes.json()) as any).status).toBe("rejected");
});

it("approval: a double click gives already_decided and changes nothing", async () => {
	const { approval, q } = await startApproval("conv-double");
	const first = await call(`/approve?${q.toString()}&decision=approve`);
	expect(((await first.json()) as any).outcome).toBe("approved");
	const second = await call(`/approve?${q.toString()}&decision=reject`);
	expect(second.status).toBe(200);
	expect(((await second.json()) as any).outcome).toBe("already_decided");
	const stateRes = await call(`/approval?id=${approval.id}&company=company-a&conv=conv-double`);
	expect(((await stateRes.json()) as any).status).toBe("approved");
});

it("approval: an expired link is refused", async () => {
	// A link whose deadline is already past is refused at the link check (410).
	const { q } = await startApproval("conv-expired-link", -1);
	const res = await call(`/approve?${q.toString()}&decision=approve`);
	expect(res.status).toBe(410);

	// A click that reaches the object after the deadline is refused there too.
	const { approval, stub } = await startApproval("conv-expired-link", -1);
	const outcome = await stub.decideApproval(approval.id, "approve");
	expect(outcome).toBe("expired");
	const state = await stub.approvalState(approval.id);
	expect(state.status).toBe("expired");
});

it("approval: a bad signature is refused with 403", async () => {
	const { q } = await startApproval("conv-badsig");
	const bad = new URLSearchParams(q);
	bad.set("sig", "tampered");
	const res = await call(`/approve?${bad.toString()}&decision=approve`);
	expect(res.status).toBe(403);
});

it("approval: unknown approval gives 404", async () => {
	const res = await call(`/approval?id=00000000-0000-0000-0000-000000000000&company=company-a&conv=conv-none`);
	expect(res.status).toBe(404);
});
