// Expert's rules: loaded at build time from what ksor build admitted (scripts/load-ksor.mjs -> ksor-admitted.json).
// Drafts are never admitted, so the worker never follows a draft.
import admitted from "./ksor-admitted.json";

export type KsorRule = {
	documentId: string;
	version: string;
	title: string;
	rule: string;
	approvedBy: string;
};

export const ADMITTED_RULES: KsorRule[] = admitted as KsorRule[];

export function getRule(documentIdPart: string): KsorRule | undefined {
	return ADMITTED_RULES.find((r) => r.documentId.includes(documentIdPart));
}

export function listAdmittedRules(): KsorRule[] {
	return [...ADMITTED_RULES];
}

export function citation(r: KsorRule): string {
	return `${r.documentId}@v${r.version}`;
}
