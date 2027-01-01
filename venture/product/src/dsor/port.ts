// Governed door (DSoR) port. Every customer-record access goes through this.
// The port is the only way to the customer's records. Tools never query Neon or a vendor API directly.

export type Money = { amount: string; currency: string };

export type TenantContext = {
	companyId: string;
	userId: string;
	role: string;
};

export type Account = { id: string; name: string; type: string };

export type Transaction = {
	id: string;
	date: string;
	description: string;
	amount: Money;
	category: string | null;
	bankLineId?: string;
};

export type JournalLine = { accountId: string; debit?: Money; credit?: Money };

export type JournalEntry = {
	id: string;
	date: string;
	accounts: JournalLine[];
	description: string;
	idempotencyKey: string;
};

export type Document = { id: string; key: string; hash: string; txId?: string; mimeType?: string };

export type Period = { id: string; month: string; status: "open" | "closed"; approvalId?: string };

export type ApprovalRecord = {
	id: string;
	companyId: string;
	reviewer: string;
	summary: string;
	status: "pending" | "approved" | "rejected" | "expired";
	expiresAt: string;
	decidedAt?: string;
	decision?: string;
};

export type Membership = { role: "owner" | "accountant" };

export interface LedgerPort {
	listAccounts(ctx: TenantContext): Promise<Account[]>;
	listTransactions(ctx: TenantContext, month: string): Promise<Transaction[]>;
	postEntries(ctx: TenantContext, entries: JournalEntry[], idempotencyKey: string, approvalId?: string): Promise<{ posted: boolean; ids: string[] }>;
	attachDocument(ctx: TenantContext, txId: string, doc: Document): Promise<void>;
	findDocumentByHash(ctx: TenantContext, hash: string): Promise<Document | null>;
	closePeriod(ctx: TenantContext, month: string, approvalId: string): Promise<Period>;
	// Added in step 18 completion:
	getMembership(ctx: TenantContext): Promise<Membership | null>;
	findEntryByIdempotencyKey(ctx: TenantContext, idempotencyKey: string): Promise<JournalEntry | null>;
	getApproval(ctx: TenantContext, approvalId: string): Promise<ApprovalRecord | null>;
}
