// Sending the signed approval link by email.
// Free provider: Resend (free tier, no card). The API key and sender come from env vars.
// If no provider is configured, the coordinator still saves the link and logs it.
import type { Approval } from "./dsor/approval";

export type MailMessage = { to: string; subject: string; text: string };
export type MailResult = { sent: boolean; id?: string; skipped?: string };
export type Mailer = { send(message: MailMessage): Promise<MailResult> };

export type ResendConfig = {
	apiKey: string;
	from: string;
	fetchImpl?: typeof fetch;
};

/** Resend free-tier adapter: one POST to https://api.resend.com/emails. */
export function makeResendMailer(config: ResendConfig): Mailer {
	const fetchImpl = config.fetchImpl ?? fetch;
	return {
		async send(message) {
			const response = await fetchImpl("https://api.resend.com/emails", {
				method: "POST",
				headers: {
					authorization: `Bearer ${config.apiKey}`,
					"content-type": "application/json",
				},
				body: JSON.stringify({
					from: config.from,
					to: [message.to],
					subject: message.subject,
					text: message.text,
				}),
			});
			if (!response.ok) {
				const body = await response.text().catch(() => "");
				throw new Error(`Resend send failed (${response.status}): ${body.slice(0, 200)}`);
			}
			const data = (await response.json().catch(() => ({}))) as { id?: string };
			return { sent: true, ...(data.id ? { id: data.id } : {}) };
		},
	};
}

export function makeMailerFromEnv(
	env: { RESEND_API_KEY?: string; APPROVAL_EMAIL_FROM?: string },
	fetchImpl: typeof fetch = fetch,
): Mailer | null {
	const apiKey = env.RESEND_API_KEY?.trim();
	const from = env.APPROVAL_EMAIL_FROM?.trim();
	if (!apiKey || !from) return null;
	return makeResendMailer({ apiKey, from, fetchImpl });
}

export function approvalEmailMessage(approval: Approval, to: string): MailMessage {
	const expires = new Date(approval.expiresAt).toISOString();
	const lines = [
		`A decision is waiting for you: ${approval.summary}`,
		"",
		`Reviewer: ${approval.reviewer}`,
		`Company: ${approval.companyId ?? "unknown"}`,
		`Approval id: ${approval.id}`,
		`Expires: ${expires}`,
		"",
		"Approve or reject with this signed, single-use link:",
		approval.link,
		"",
		"Do not forward this link. It stops working after the first answer or at the expiry time.",
	];
	return {
		to,
		subject: `Ledger Desk approval needed: ${approval.summary}`.slice(0, 180),
		text: lines.join("\n"),
	};
}

export async function sendApprovalEmail(mailer: Mailer | null, approval: Approval, to?: string): Promise<MailResult> {
	if (!to) return { sent: false, skipped: "no reviewer email" };
	if (!mailer) return { sent: false, skipped: "no mail provider configured" };
	return mailer.send(approvalEmailMessage(approval, to));
}
