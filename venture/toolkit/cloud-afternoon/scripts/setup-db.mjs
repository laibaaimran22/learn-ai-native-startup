// oxlint-disable no-console -- this setup script prints its progress
// Creates the notes table, row-level security and the Worker's role in Neon,
// inserts two made-up companies' rows, and writes .dev.vars for local dev.
// Reads secrets from .env (git-ignored). Never prints a secret.
import { readFileSync, writeFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const env = Object.fromEntries(
	readFileSync(new URL("../.env", import.meta.url), "utf8")
		.split(/\r?\n/)
		.filter((line) => line.includes("="))
		.map((line) => {
			const i = line.indexOf("=");
			return [
				line.slice(0, i).trim(),
				line
					.slice(i + 1)
					.trim()
					.replaceAll(/^"|"$/g, ""),
			];
		}),
);

const admin = neon(env.ADMIN_DATABASE_URL);

// No hex password needs escaping inside a SQL string literal.
if (!/^[0-9a-f]+$/.test(env.APP_DB_PASSWORD)) {
	throw new Error("APP_DB_PASSWORD must be hex");
}

const existing = await admin`select 1 from pg_roles where rolname = 'app_user'`;
if (existing.length === 0) {
	await admin.query(`CREATE ROLE app_user LOGIN PASSWORD '${env.APP_DB_PASSWORD}' NOBYPASSRLS`);
} else {
	await admin.query(`ALTER ROLE app_user WITH LOGIN PASSWORD '${env.APP_DB_PASSWORD}' NOBYPASSRLS`);
}
await admin.query("GRANT USAGE, CREATE ON SCHEMA public TO app_user");
console.log("Role app_user ready (LOGIN, NOBYPASSRLS)");

// Start clean if an earlier attempt left a table behind. This is scratch data.
await admin.query("drop table if exists notes");

const url = new URL(env.ADMIN_DATABASE_URL);
url.username = "app_user";
url.password = env.APP_DB_PASSWORD;
const appUrl = url.toString();

const migration = readFileSync(new URL("../migrations/001_notes_rls.sql", import.meta.url), "utf8")
	.split(";")
	.map((s) => s.trim())
	.filter((s) => s.length > 0 && !s.split(/\r?\n/).every((line) => line.trim().startsWith("--")));

// Run the migration as the Worker's own role, so app_user owns the table.
const app = neon(appUrl);
for (const statement of migration) {
	await app.query(statement);
}
console.log("Migration 001 applied as app_user:", migration.length, "statements");

// Made-up toolkit data only. Two shops.
await admin.query("delete from notes where company_id in ('shop-a', 'shop-b')");
await admin.query("insert into notes (company_id, body) values ($1, $2), ($1, $3), ($4, $5)", [
	"shop-a",
	"cash sale 1200",
	"card sale 3400",
	"shop-b",
	"bank loan 9000",
]);
const counts =
	await admin`select company_id, count(*)::int as rows from notes group by company_id order by company_id`;
console.log("Seeded rows:", JSON.stringify(counts));

// Check what the app role itself sees with no company set: it must see nothing.
const noCompany = await app`select count(*)::int as rows from notes`;
console.log("Rows visible to app_user with no company set:", JSON.stringify(noCompany));

writeFileSync(new URL("../.dev.vars", import.meta.url), `DATABASE_URL="${appUrl}"\n`);
console.log("Wrote .dev.vars for role app_user (secret not printed)");
