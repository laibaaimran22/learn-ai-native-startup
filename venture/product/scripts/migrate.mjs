// Apply docs/schema.sql to the Neon dev branch (DATABASE_URL in .dev.vars).
import { readFileSync } from "node:fs";
import { openSql, splitStatements } from "./db.mjs";

const sql = openSql();
const script = readFileSync("docs/schema.sql", "utf8");
const statements = splitStatements(script);

console.log(`migrate: ${statements.length} statements`);
for (const stmt of statements) {
	const first = stmt.split(/\s+/).slice(0, 4).join(" ");
	await sql.query(stmt);
	console.log(`ok  ${first}`);
}

const tables = await sql.query(
	`SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity
	 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
	 WHERE n.nspname = 'public' AND c.relkind = 'r'
	 ORDER BY c.relname`,
);
console.log("tables:");
for (const t of tables) {
	console.log(`  ${t.relname}  rls=${t.relrowsecurity}  forced=${t.relforcerowsecurity}`);
}

const trigger = await sql.query(
	`SELECT tgname FROM pg_trigger WHERE tgname = 'audit_log_no_update'`,
);
console.log(`audit trigger: ${trigger.length > 0 ? "present" : "MISSING"}`);
