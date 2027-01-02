// Create a non-bypass application role for the Neon dev branch so forced RLS truly applies.
// The owner role (neondb_owner) has BYPASSRLS, so the app must not use it.
// After this: DATABASE_URL = app role, DATABASE_ADMIN_URL = owner role (migrations only).
// Run: node scripts/setup-app-role.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { readDevVar } from "./db.mjs";

const APP_ROLE = "ledger_app";
let ownerUrl;
try {
	ownerUrl = readDevVar("DATABASE_ADMIN_URL");
} catch {
	ownerUrl = readDevVar("DATABASE_URL");
}
const parsed = new URL(ownerUrl);
const password = "ld_" + Buffer.from(crypto.getRandomValues(new Uint8Array(18))).toString("hex");

const sql = neon(ownerUrl);
await sql.query(`DO $$
DECLARE pw text := '${password}';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${APP_ROLE}') THEN
    EXECUTE format('CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOBYPASSRLS NOREPLICATION NOCREATEDB NOCREATEROLE', '${APP_ROLE}', pw);
  ELSE
    EXECUTE format('ALTER ROLE %I LOGIN PASSWORD %L NOBYPASSRLS NOSUPERUSER', '${APP_ROLE}', pw);
  END IF;
END $$;`);
await sql.query(`GRANT USAGE ON SCHEMA public TO ${APP_ROLE}`);
await sql.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${APP_ROLE}`);
await sql.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${APP_ROLE}`);
await sql.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${APP_ROLE}`);
await sql.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO ${APP_ROLE}`);
// audit_log is append-only for the app too: no UPDATE or DELETE privilege.
await sql.query(`REVOKE UPDATE, DELETE ON audit_log FROM ${APP_ROLE}`);
// case_records is append-only for the app too: no UPDATE or DELETE privilege.
await sql.query(`REVOKE UPDATE, DELETE ON case_records FROM ${APP_ROLE}`);

const appUrl = new URL(ownerUrl);
appUrl.username = APP_ROLE;
appUrl.password = password;
const appUrlString = appUrl.toString();

// Update .dev.vars: keep the owner URL as DATABASE_ADMIN_URL and make DATABASE_URL the app role.
const envPath = ".dev.vars";
const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
function setLine(name, value) {
	const i = lines.findIndex((l) => l.startsWith(`${name}=`));
	if (i >= 0) lines[i] = `${name}=${value}`;
	else lines.push(`${name}=${value}`);
}
if (!existsSync(envPath)) throw new Error(".dev.vars missing");
if (!lines.some((l) => l.startsWith("DATABASE_ADMIN_URL="))) {
	setLine("DATABASE_ADMIN_URL", JSON.stringify(ownerUrl));
}
setLine("DATABASE_URL", JSON.stringify(appUrlString));
writeFileSync(envPath, lines.join("\n"));

// Check: the app role must not bypass RLS.
const check = await sql.query(`SELECT rolbypassrls, rolsuper FROM pg_roles WHERE rolname = '${APP_ROLE}'`);
console.log(`app role ${APP_ROLE}: bypassrls=${check[0].rolbypassrls} super=${check[0].rolsuper}`);
console.log(".dev.vars updated: DATABASE_URL is the app role, DATABASE_ADMIN_URL is the owner (migrations only)");
