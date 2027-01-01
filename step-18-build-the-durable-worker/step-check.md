# Checker report: step check of step-18-build-the-durable-worker

Made by the work-checker skill (scripts/check.py). No AI: the same files always give the same report. Saved unedited; to change it, run the check again.

**Read:** `step-18-build-the-durable-worker\README.md` (its Submission checklist); the files in `step-18-build-the-durable-worker` and `venture/`; `venture/docs/decision-log.md`; git (tracked files, commits, tags, changes)

## Exceptions to look into (12)

- [ ] NOTES.md: no Gilsdorf round with a grade out of 10 in NOTES.md
- [ ] NOTES.md: no `Practice: N of M` line: record your score and the domain of each miss (the score is not graded)
- [ ] Git: no lockfile committed: pin versions
- [ ] Git: no lockfile committed: pin versions
- [ ] Git: no lockfile committed: pin versions
- [ ] Git: no lockfile committed: pin versions
- [ ] Git: no lockfile committed: pin versions
- [ ] Git: no lockfile committed: pin versions
- [ ] Git: no lockfile committed: pin versions
- [ ] Secrets: looks like a Postgres connection string with a password: if it is real and was ever committed, rotate it, then remove it
- [ ] Secrets: looks like a Postgres connection string with a password: if it is real and was ever committed, rotate it, then remove it
- [ ] The product's stack and rails (AGENTS.md): a module-level collection is written to: `venture\product\scripts\load-ksor.mjs` line 42 (`admitted`); `venture\product\scripts\run-jobs.ts` line 66 (`seeded`); `venture\product\scripts\run-jobs.ts` line 88 (`perJob`) (check it is a constant, not data)

## What the code checked

**Files the checklist names**

| Check | Result |
| --- | --- |
| `cost-report.md` (found at `venture\product\docs\cost-report.md`) | yes |

**NOTES.md**

| Check | Result |
| --- | --- |
| NOTES.md starts with your "Done when" sentence | yes |
| Your Gilsdorf grades (out of 10) are recorded | **no**: no Gilsdorf round with a grade out of 10 in NOTES.md |
| A practice record (`Practice: 8 of 11 (...)`) | **no**: no `Practice: N of M` line: record your score and the domain of each miss (the score is not graded) |
| Reflection: what you learned | yes |
| Reflection: what was hard and how you got past it | yes |
| Reflection: what you will learn next on your own | yes |

**The decision log**

| Check | Result |
| --- | --- |
| The decision log has step 18's main decision | yes |
| It says who decided, and the main decision is marked as yours | not checked: no row for this step says "me": the step's main decision is yours; if it isn't a table, check it says who decided |

**Git**

| Check | Result |
| --- | --- |
| `.dev.vars` (local secrets) is not committed | yes |
| `.env` (local secrets) is not committed | yes |
| `node_modules/` is not committed | yes |
| `.wrangler/` is not committed | yes |
| `.cloudflare/` is not committed | yes |
| `dist/` (build output) is not committed | yes |
| A lockfile is committed beside `venture/ksor/package.json` | **no**: no lockfile committed: pin versions |
| A lockfile is committed beside `venture/ksor/system/site/package.json` | **no**: no lockfile committed: pin versions |
| A lockfile is committed beside `venture/product/package.json` | **no**: no lockfile committed: pin versions |
| A lockfile is committed beside `venture/toolkit/cloud-afternoon/package.json` | **no**: no lockfile committed: pin versions |
| A lockfile is committed beside `venture/toolkit/cost-model/package.json` | **no**: no lockfile committed: pin versions |
| A lockfile is committed beside `venture/toolkit/match-bank-line/package.json` | **no**: no lockfile committed: pin versions |
| A lockfile is committed beside `venture/toolkit/tiny-worker/package.json` | **no**: no lockfile committed: pin versions |
| Tag step-18-done | not checked: not tagged yet: tag the commit in GitHub Desktop once the step is complete (a gate step only once its evidence from real people is in) |
| Everything is committed | not checked: 44 changed or new file(s) in the step folder or venture/ not committed yet (review them in GitHub Desktop) |

**Secrets**

| Check | Result |
| --- | --- |
| `venture\toolkit\cloud-afternoon\.dev.vars.example` line 1 | **no**: looks like a Postgres connection string with a password: if it is real and was ever committed, rotate it, then remove it |
| `venture\toolkit\cloud-afternoon\.env.example` line 1 | **no**: looks like a Postgres connection string with a password: if it is real and was ever committed, rotate it, then remove it |
| `venture\product\.dev.vars` holds a key, git-ignored and never committed, so it stays on your computer: the right place for it | yes |

**Real people's details**

| Check | Result |
| --- | --- |
| No email address or phone number in the step folder or venture/ | yes |

**The product's stack and rails (AGENTS.md)**

| Check | Result |
| --- | --- |
| `venture/product/` has its package.json | yes |
| No wrangler config: the Worker is configured in cloudflare.config.ts | yes |
| No wrangler dependency | yes |
| A typed cloudflare.config.ts | yes |
| `venture\product\cloudflare.config.ts` sets compatibilityDate | yes |
| `venture\product\cloudflare.config.ts` has no nodejs_compat flag | yes |
| Zod 4 | yes |
| A `test` script | yes |
| A `typecheck` script | yes |
| No data kept in the Worker's memory between requests | **no**: a module-level collection is written to: `venture\product\scripts\load-ksor.mjs` line 42 (`admitted`); `venture\product\scripts\run-jobs.ts` line 66 (`seeded`); `venture\product\scripts\run-jobs.ts` line 88 (`perJob`) (check it is a constant, not data) |
| No tool input takes a company or user ID | yes |
| Migrations force row-level security | yes |
| No role is given BYPASSRLS | yes |
| The company is set per transaction with set_config | yes |
| Side effects carry an idempotency key (api.memo or an idempotency key) | yes |
| Tests run from recorded model answers, with no key | yes |

**Typecheck and tests**

| Check | Result |
| --- | --- |
| Not run | not checked: run again with --run in Claude Code or Codex, after `npm install` in venture/product |

**Exam rules**

| Check | Result |
| --- | --- |
| No Mock A or Mock B question copied into a file you wrote | yes |

**Saved checker reports**

| Check | Result |
| --- | --- |
| `step-18-build-the-durable-worker\step-check.md` is unedited | yes |


Seal (lets `stepcheck` confirm this report is unedited): 6c594922c8c347df
