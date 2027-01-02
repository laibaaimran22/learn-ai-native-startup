// Outbox consumer: handles recorded events once, with a real effect in the case file.
// Used by POST /consume-outbox and by the scheduled Cron Trigger.
import { createCaseFileStore, type CaseFileStore } from "./case-file";
import { consumeOnce, createOutboxStore, type OutboxStore } from "./outbox";

export type ConsumerStores = { outbox?: OutboxStore; caseFile?: CaseFileStore };

export async function consumeOutboxEvent(
	env: { DATABASE_URL?: string },
	companyId: string,
	eventId: string,
	stores: ConsumerStores = {},
): Promise<{ accepted: boolean }> {
	const outbox = stores.outbox ?? createOutboxStore(env);
	const caseFile = stores.caseFile ?? createCaseFileStore(env);
	const ev = await outbox.get({ companyId, eventId });
	if (!ev) return { accepted: false };
	return await consumeOnce(outbox, companyId, eventId, async () => {
		if (ev.kind === "close.delivered") {
			const month = String((ev.payload as { month?: unknown } | null)?.month ?? "");
			if (!month) return;
			const matterId = await caseFile.createMatter({ companyId, key: `monthly-close:${month}` });
			await caseFile.appendRecord({
				companyId,
				matterId,
				kind: "episode",
				origin: "observed",
				validFrom: new Date().toISOString(),
				payload: { consumedEventId: eventId, kind: ev.kind },
				ksorVersions: [],
			});
		}
	});
}

export async function consumePendingOutbox(
	env: { DATABASE_URL?: string },
	companyId: string,
	stores: ConsumerStores = {},
): Promise<{ eventId: string; accepted: boolean }[]> {
	const outbox = stores.outbox ?? createOutboxStore(env);
	const pending = await outbox.listPending({ companyId });
	const results: { eventId: string; accepted: boolean }[] = [];
	for (const ev of pending) {
		const r = await consumeOutboxEvent(env, companyId, ev.eventId, { ...stores, outbox });
		results.push({ eventId: ev.eventId, accepted: r.accepted });
	}
	return results;
}
