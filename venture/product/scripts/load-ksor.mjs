// Build-time loader: runs `ksor build` in venture/ksor, reads the build lock, and writes
// src/ksor-admitted.json with the documents the build admitted (with their content version).
// Only documents admitted by ksor build reach the worker. Drafts never reach it.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, basename } from "node:path";
import { spawnSync } from "node:child_process";

const ksorDir = join(import.meta.dirname, "..", "..", "ksor");
const outFile = join(import.meta.dirname, "..", "src", "ksor-admitted.json");
const bin = process.platform === "win32" ? "ksor.exe" : "ksor";

const lockFile = join(ksorDir, "build.lock.json");
const beforeRaw = existsSync(lockFile) ? readFileSync(lockFile, "utf8") : null;
const build = spawnSync(join(ksorDir, "node_modules", ".bin", bin), ["build"], { cwd: ksorDir, encoding: "utf8" });
if (build.status !== 0) {
	console.error(build.stdout || "");
	console.error(build.stderr || "");
	throw new Error(`ksor build failed with exit code ${build.status}`);
}

let lockRaw = readFileSync(lockFile, "utf8");
const lock = JSON.parse(lockRaw);
// ksor build writes a fresh as_of timestamp even when nothing changed. Keep the
// committed timestamp when the build is otherwise identical, so the loader does
// not make the working tree dirty.
if (beforeRaw) {
	try {
		const before = JSON.parse(beforeRaw);
		const strip = (obj) => {
			const { as_of, ...rest } = obj;
			return JSON.stringify(rest);
		};
		if (strip(before) === strip(lock)) {
			writeFileSync(lockFile, beforeRaw);
			lockRaw = beforeRaw;
		}
	} catch {
		// Keep the new lock if the old one cannot be parsed.
	}
}
function collectAdmitted(lock, ksorDir) {
	const admitted = [];
	let skipped = 0;

	for (const doc of lock.documents ?? []) {
	if (!Array.isArray(doc.admitted) || doc.admitted.length === 0) continue;
	if (doc.status === "draft") continue;
	const file = join(ksorDir, "knowledge", doc.path);
	const bytes = readFileSync(file);
	const sha = createHash("sha256").update(bytes).digest("hex");
	if (sha !== doc.sha256) {
		// Source changed after the build lock was written: never admit stale content.
		skipped++;
		continue;
	}
	const text = bytes.toString("utf8");
	const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	const title = fm?.[1].match(/^title:\s*(.+)$/m)?.[1].trim() ?? doc.path;
	const approval = fm?.[1].match(/approval:\s*\r?\n\s*by:\s*(\S+)/);
	const approvedBy = approval?.[1] ?? null;
	const rule = text.match(/^Rule:\s*([\s\S]*?)(?:\r?\n\r?\n|$)/m)?.[1].trim() ?? "";
	if (!approvedBy || !rule) {
		skipped++;
		continue;
	}
		admitted.push({
			documentId: basename(doc.path).replace(/\.md$/, ""),
			version: sha.slice(0, 12),
			title,
			rule,
			approvedBy,
			status: doc.status,
		});
	}

	return { admitted, skipped };
}

const { admitted, skipped } = collectAdmitted(lock, ksorDir);

writeFileSync(outFile, JSON.stringify(admitted, null, 2) + "\n");
console.log(`ksor build: ${admitted.length} admitted${skipped ? `, ${skipped} skipped` : ""} (ksor ${lock.ksor_version}, build ${lock.build_id.slice(0, 19)})`);
