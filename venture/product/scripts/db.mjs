// Read DATABASE_URL from .dev.vars and open a Neon client (HTTP, one-shot queries).
import { readFileSync, existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

export function readDevVar(name) {
	if (!existsSync(".dev.vars")) throw new Error(".dev.vars not found");
	const line = readFileSync(".dev.vars", "utf8")
		.split(/\r?\n/)
		.find((l) => l.startsWith(`${name}=`));
	if (!line) throw new Error(`${name} missing from .dev.vars`);
	let value = line.slice(name.length + 1).trim().replace(/^"|"$/g, "");
	// Accept values pasted as: psql 'postgresql://...'
	const wrapped = /^psql\s+['"]([^'"]+)['"]$/.exec(value.trim());
	if (wrapped) value = wrapped[1];
	return value.replace(/^"|"$/g, "").trim();
}

export function openSql() {
	// Admin connection (table owner) for DDL and maintenance. The app uses DATABASE_URL (non-bypass role).
	return neon(readDevVar("DATABASE_ADMIN_URL") || readDevVar("DATABASE_URL"));
}

// Split a SQL script into single statements, honoring single quotes,
// dollar-quoted blocks ($$ ... $$) and line comments.
export function splitStatements(text) {
	const out = [];
	let cur = "";
	let i = 0;
	let dollar = null;
	let single = false;
	while (i < text.length) {
		const ch = text[i];
		const next = text[i + 1];
		if (dollar) {
			if (text.startsWith(dollar, i)) {
				cur += dollar;
				i += dollar.length;
				dollar = null;
				continue;
			}
			cur += ch;
			i++;
			continue;
		}
		if (single) {
			cur += ch;
			if (ch === "'") {
				if (next === "'") {
					cur += next;
					i += 2;
					continue;
				}
				single = false;
			}
			i++;
			continue;
		}
		if (ch === "-" && next === "-") {
			while (i < text.length && text[i] !== "\n") i++;
			cur += "\n";
			i++;
			continue;
		}
		if (ch === "'") {
			single = true;
			cur += ch;
			i++;
			continue;
		}
		if (ch === "$") {
			const m = /^\$[A-Za-z0-9_]*\$/.exec(text.slice(i));
			if (m) {
				dollar = m[0];
				cur += dollar;
				i += dollar.length;
				continue;
			}
		}
		if (ch === ";") {
			const s = cur.trim();
			if (s) out.push(s);
			cur = "";
			i++;
			continue;
		}
		cur += ch;
		i++;
	}
	const rest = cur.trim();
	if (rest) out.push(rest);
	return out;
}
