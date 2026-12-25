# Step 05: The Cloud in an Afternoon — NOTES

Done when: `venture/toolkit/cloud-afternoon/` deploys a Worker named `ledger-desk-toolkit` with three routes (`/hello`, `/count/<company>` with a Durable Object, `/rows` reading a Neon table with forced row-level security), its tests prove one company cannot read another's rows, `cloud.png` shows the deployed `/rows`, and `CLEANUP.md` records every resource deleted.

Route: On my own
Hours: in class 0 · at home 5 · with real people 0 · total 5

## What I did

- Set the Cloudflare billing notification first, before any deploy: alert type `billing_usage_alert`, product `worker_requests`, limit 50,000. The free plan allows 100,000 requests a day. No paid plan and no card.
- Made the Worker project in `venture/toolkit/cloud-afternoon/` with `cf init`, Worker name `ledger-desk-toolkit`, compatibility date 2026-12-22 (UTC). I left observability off so no log or trace charges apply.
- Declared the Durable Object `Counter` in `cloudflare.config.ts` with `exports.durableObject({ storage: "sqlite" })`.
- Wrote `src/index.ts` with three routes: `/hello`; `/count/<company>` (a Durable Object named `company:<company>` that keeps a counter); `/rows` (reads the Neon table `notes`).
- Made the Neon project `ledger-desk-toolkit` on the free plan (0.5 GB limit, region aws-ap-southeast-1).
- Wrote `migrations/001_notes_rls.sql`: table `notes(company_id text, body text)`, row-level security enabled and forced, and policy `notes_tenant_isolation` using `current_setting('app.company_id', true)` for `USING` and `WITH CHECK`.
- Made the role `app_user` with LOGIN and NOBYPASSRLS. `app_user` owns the table, so FORCE ROW LEVEL SECURITY is what keeps its own queries filtered too.
- Wrote `scripts/setup-db.mjs` to create the role, run the migration as `app_user`, add two made-up shops' rows (shop-a: 2 rows, shop-b: 1 row), and write the app role's connection string to the git-ignored `.dev.vars`. The admin connection string stayed only in the git-ignored `.env`, and the app_user string only in `.dev.vars`; neither file was committed, and the tracked files are placeholders only.
- `/rows` takes the company from the test header `x-company-id` (this toolkit only; from step 20 the company comes from the signed-in user). It sets `app.company_id` with `set_config(..., true)` in the same transaction as the read. An optional `?company=` filter lets a caller ask for another company's rows.
- Before deploy, I ran `cf dev` locally and checked that shop-a and shop-b counters stayed separate.
- I approved the deploy, and the assistant deployed the Worker with the secret read from `.dev.vars` (never printed). Then I checked all three routes and took `cloud.png`.
- My co-founder asked me to explain the row-level security policy back to them; I explained it and they corrected me where needed.
- I deleted the resources. Details are in `CLEANUP.md`.

## Dr. Gilsdorf rounds (on the cloud-afternoon toolkit, done for real on 2026-12-22)

- Grade: 9.5/10 (clear: 9.5, specific: 9.5, honest: 9.5). The co-founder gave this grade. It is a judgment, not a test result.
- Round 1: grade 8/10 (clear: 8, specific: 7, honest: 9). The tests passed and `npm run check` failed: formatting issues in `package.json` and `scripts/setup-db.mjs`, and 5 `no-console` lint errors in `scripts/setup-db.mjs`. Only shop-a's own view was tested; there was no test for shop-b's own row, a company with no rows, parallel counts, or an unknown route. The counter's read-modify-write was not in a transaction.
- What I improved: added 4 tests (shop-b sees only its own row, a company with no rows sees nothing, ten parallel counts for one company are 1 to 10, an unknown route answers 404); put the counter's read-and-write in `ctx.storage.transaction`; disabled `no-console` for the setup script with a reason; ran the formatter.
- Round 2: grade 9.5/10 (clear: 9.5, specific: 9.5, honest: 9.5). Evidence:
  - `npm test`: 9/9 tests pass.
  - Failure check: after `NO FORCE`, 5 tests failed and 4 passed; the failures showed all 3 rows leaking, including shop-b's row to shop-a. After `FORCE` again, 9/9 passed.
  - `npm run check` (cf workers types + vp check): pass; all 9 files formatted, no warnings, lint or type errors.
- Honest notes: the parallel-count test passed on the old code too, so it shows coverage but did not prove a race. No second AI review was done; the method asks for that only on milestone steps, and this is not one.
- The tests need a Neon database, so I made a scratch Neon project again for these rounds (`ledger-desk-toolkit-gilsdorf`, id `delicate-sunset-76038848`) and deleted it again at the end.

## What I would do differently

- Create the `app_user` role before building, so the migration runs as the Worker's own role from the start.
- Run `npm run check` (lint and format), not only typecheck, before the first grade.

## Practice questions

Score: 7/10. Missed Q2, Q6 and Q7, all Domain 4 (Building Universal AI Applications, 4.4 Durable Workers and 4.7 Multi-Tenant Data). Re-read the Key concepts section. Answered alone, without AI, before opening the answers.

- Q2 miss: the Durable Object name must come from the verified sign-in, never from a value the caller sends. Re-read the tenant isolation note.
- Q6 miss: state belongs in a Durable Object or a database, not in module-level memory. Re-read the Durable Object note.
- Q7 miss: without FORCE ROW LEVEL SECURITY, the table owner bypasses the policies. Re-read the app_user and FORCE RLS note.

## Reflection

- What I learned: A database rule only protects you when it is forced, and the app's role must not have BYPASSRLS. With both in place, a query with no company set returns nothing, not everything.
- What was hard and how I got past it: The first migration failed because my admin role was not allowed to give the table to `app_user`. I changed the plan so the migration runs as `app_user` and the table belongs to it. The Cloudflare CLI also failed to install with npm, so we used bun for the install.
- What I will learn next on my own: How to write and test row-level security policies for a new table without help, and how to delete cloud resources safely.
