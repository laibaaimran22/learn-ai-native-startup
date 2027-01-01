import { describe, it, expect } from "vitest";
import { approvalEmailMessage, makeMailerFromEnv, makeResendMailer, sendApprovalEmail } from "../src/mail";
import { createApprovalLink } from "../src/dsor/approval";

describe("approval email (Resend free tier)", () => {
	it("sends one POST to Resend with the signed link", async () => {
		const calls: { url: string; init: RequestInit }[] = [];
		const fakeFetch = (async (url: string | URL | Request, init?: RequestInit) => {
			calls.push({ url: String(url), init: init ?? {} });
			return new Response(JSON.stringify({ id: "email-1" }), { status: 200, headers: { "content-type": "application/json" } });
		}) as typeof fetch;
		const mailer = makeResendMailer({ apiKey: "re_test_key", from: "Ledger Desk <approvals@example.com>", fetchImpl: fakeFetch });
		const approval = createApprovalLink("accountant", "Expense 9000 PKR at Big Supplier", 24, "secret", {
			companyId: "company-a",
			conversationId: "conv-1",
			reviewerEmail: "reviewer@example.com",
		});
		const result = await sendApprovalEmail(mailer, approval, "reviewer@example.com");
		expect(result).toEqual({ sent: true, id: "email-1" });
		expect(calls).toHaveLength(1);
		expect(calls[0]!.url).toBe("https://api.resend.com/emails");
		expect(calls[0]!.init.method).toBe("POST");
		expect((calls[0]!.init.headers as Record<string, string>)["authorization"]).toBe("Bearer re_test_key");
		const body = JSON.parse(String(calls[0]!.init.body));
		expect(body.from).toBe("Ledger Desk <approvals@example.com>");
		expect(body.to).toEqual(["reviewer@example.com"]);
		expect(body.subject).toContain("Big Supplier");
		expect(body.text).toContain(approval.link);
		expect(body.text).toContain(approval.id);
	});

	it("reports a failed Resend response", async () => {
		const fakeFetch = (async () => new Response("bad key", { status: 401 })) as typeof fetch;
		const mailer = makeResendMailer({ apiKey: "re_bad", from: "approvals@example.com", fetchImpl: fakeFetch });
		const approval = createApprovalLink("owner", "Close month", 24, "secret");
		await expect(sendApprovalEmail(mailer, approval, "owner@example.com")).rejects.toThrow(/Resend send failed \(401\)/);
	});

	it("is off when no provider is configured, and skips when there is no address", async () => {
		expect(makeMailerFromEnv({})).toBeNull();
		expect(makeMailerFromEnv({ RESEND_API_KEY: "re_x" })).toBeNull();
		expect(makeMailerFromEnv({ APPROVAL_EMAIL_FROM: "a@example.com" })).toBeNull();
		expect(makeMailerFromEnv({ RESEND_API_KEY: "re_x", APPROVAL_EMAIL_FROM: "a@example.com" })).not.toBeNull();
		const approval = createApprovalLink("owner", "Close month", 24, "secret");
		expect(await sendApprovalEmail(null, approval, "owner@example.com")).toEqual({ sent: false, skipped: "no mail provider configured" });
		expect(await sendApprovalEmail(null, approval)).toEqual({ sent: false, skipped: "no reviewer email" });
		const msg = approvalEmailMessage(approval, "owner@example.com");
		expect(msg.to).toBe("owner@example.com");
		expect(msg.text).toContain(approval.link);
		expect(msg.text).toContain("Expires:");
	});
});
