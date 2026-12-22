-- Migration 001: a notes table with row-level security enabled and forced.
-- Run as app_user (the Worker's role: LOGIN, NOBYPASSRLS) by scripts/setup-db.mjs.
-- app_user owns the table, so FORCE ROW LEVEL SECURITY is what keeps its own
-- queries filtered too. Without FORCE, the owner would bypass the policy.

CREATE TABLE notes (
  company_id text NOT NULL,
  body text NOT NULL
);

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes FORCE ROW LEVEL SECURITY;

-- current_setting('app.company_id', true) returns NULL when it is not set.
-- A NULL comparison is never true, so a query with no company set reads no rows.
CREATE POLICY notes_tenant_isolation ON notes
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));
