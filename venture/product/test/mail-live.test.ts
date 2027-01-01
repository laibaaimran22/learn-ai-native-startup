// Live approval email through Resend (free tier). No key is hard-coded:
// the test reads RESEND_API_KEY, APPROVAL_EMAIL_FROM and APPROVAL_REVIEWER_EMAIL from .dev.vars.
// It is skipped when those vars are missing, so normal test runs stay offline.
import { env } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";
import { makeMailerFromEnv, sendApprovalEmail } from "../src/mail";
import { createApprovalLink } from "../src/dsor/approval";

const vars = env as {
	RESEND_API_KEY?: string;
	APPROVAL_EMAIL_FROM?: string;
	APPROVAL_REVIEWER_EMAIL?: string;
};
const ready = Boolean(vars.RESEND_API_KEY && vars.APPROVAL_EMAIL_FROM && vars.APPROVAL_REVIEWER_EMAIL);

it.skipIf(!ready)(
	"live Resend sends the signed approval link email",
	async () => {
		const mailer = makeMailerFromEnv(vars);
		expect(mailer).not.toBeNull();
		const approval = createApprovalLink(
			"accountant",
			"Live test: expense 4250 PKR at Metro Flour",
			24,
			"live-test-secret",
			{
				companyId: "live-test",
				conversationId: "live-test",
				reviewerEmail: vars.APPROVAL_REVIEWER_EMAIL,
			},
		);
		const result = await sendApprovalEmail(mailer, approval, vars.APPROVAL_REVIEWER_EMAIL);
		expect(result.sent).toBe(true);
		expect(result.id).toMatch(/^[0-9a-f-]{8,}$/);
	},
	60000,
);
