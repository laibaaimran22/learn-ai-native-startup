/// <reference types="@cloudflare/workers-types" />

interface Env {
	AI: Ai;
	DATABASE_URL: string;
	GROQ_API_KEY: string;
}