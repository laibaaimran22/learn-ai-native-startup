/// <reference types="@cloudflare/workers-types" />

interface Env {
	AI: Ai;
	DATABASE_URL: string;
	GROQ_API_KEY: string;
	APPROVAL_SECRET?: string;
	RECEIPTS?: R2Bucket;
	// Free email provider (Resend free tier) for the signed approval link.
	RESEND_API_KEY?: string;
	APPROVAL_EMAIL_FROM?: string;
	APPROVAL_REVIEWER_EMAIL?: string;
	MONTHLY_CLOSE?: any;
	COORDINATOR?: DurableObjectNamespace;
	WEBHOOK_SECRET?: string;
}
