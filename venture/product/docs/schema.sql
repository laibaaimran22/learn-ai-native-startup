-- Worker's record and customer ledger in Neon (dev branch). Forced row-level security per company.

-- ---- Worker record tables ----

CREATE TABLE IF NOT EXISTS assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  conversation_id TEXT NOT NULL,
  assigned_to TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES assignments(id),
  company_id TEXT NOT NULL,
  step_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  result JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  reviewer TEXT NOT NULL,
  reviewer_email TEXT,
  summary TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  link TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ,
  decision TEXT,
  conversation_id TEXT,
  task_id TEXT
);
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS conversation_id TEXT;
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS task_id TEXT;
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS reviewer_email TEXT;

CREATE TABLE IF NOT EXISTS outcomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  step_id UUID REFERENCES steps(id),
  outcome TEXT NOT NULL,
  evidence JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, hash)
);

-- Append-only audit log. The app can INSERT and SELECT, never UPDATE or DELETE.
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  action TEXT NOT NULL,
  decision JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION forbid_audit_change() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS audit_log_no_update ON audit_log;
CREATE TRIGGER audit_log_no_update BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION forbid_audit_change();

-- ---- Customer ledger tables behind the DSoR port (native-neon adapter) ----

CREATE TABLE IF NOT EXISTS members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, user_id)
);

CREATE TABLE IF NOT EXISTS accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  date DATE NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC(18,4) NOT NULL,
  currency TEXT NOT NULL,
  category TEXT,
  bank_line_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  date DATE NOT NULL,
  description TEXT NOT NULL,
  accounts JSONB NOT NULL DEFAULT '[]'::jsonb,
  idempotency_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  tx_id TEXT NOT NULL,
  key TEXT NOT NULL,
  hash TEXT NOT NULL,
  mime_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, hash)
);

CREATE TABLE IF NOT EXISTS periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  month TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  approval_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, month)
);

-- ---- Case file (SSoR): one matter per shop-month, append-only records ----

CREATE TABLE IF NOT EXISTS matters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, key)
);

CREATE TABLE IF NOT EXISTS case_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  matter_id UUID NOT NULL REFERENCES matters(id),
  kind TEXT NOT NULL,
  origin TEXT NOT NULL,
  valid_from TIMESTAMPTZ NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  supersedes UUID REFERENCES case_records(id),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  ksor_versions JSONB NOT NULL DEFAULT '[]'::jsonb,
  evidence_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- case_records is append-only: the app may INSERT and SELECT, never UPDATE or DELETE.
CREATE OR REPLACE FUNCTION forbid_case_record_change() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'case_records is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS case_records_no_update ON case_records;
CREATE TRIGGER case_records_no_update BEFORE UPDATE OR DELETE ON case_records
  FOR EACH ROW EXECUTE FUNCTION forbid_case_record_change();

-- ---- Outbox: events written in the same transaction as the change ----

CREATE TABLE IF NOT EXISTS outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  UNIQUE (company_id, event_id)
);

-- Cron helper: the companies that already have a monthly close matter, so the daily
-- schedule starts closes for active companies only (ids only, no row data).
-- SECURITY DEFINER runs as the table owner so the app role can read this list without bypassing RLS.
CREATE OR REPLACE FUNCTION list_close_company_ids() RETURNS SETOF text
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT DISTINCT company_id FROM matters WHERE key LIKE 'monthly-close:%' ORDER BY company_id
$$;
DROP FUNCTION IF EXISTS list_company_ids();
REVOKE ALL ON FUNCTION list_close_company_ids() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION list_close_company_ids() TO ledger_app;

-- Forced row-level security on every table.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['assignments','steps','approvals','outcomes','receipts','audit_log','members','accounts','transactions','journal_entries','documents','periods','matters','case_records','outbox'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS company_isolation_%s ON %I', t, t);
    EXECUTE format('CREATE POLICY company_isolation_%s ON %I USING (company_id = current_setting(''app.company_id'', true)) WITH CHECK (company_id = current_setting(''app.company_id'', true))', t, t);
  END LOOP;
END $$;
