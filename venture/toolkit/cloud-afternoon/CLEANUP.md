# Cleanup — Step 5 resources

Every resource made for the Step 5 toolkit, and how to delete it.
Do not delete anything until the deployed `/rows` screenshot (`cloud.png`) is taken.

## 1. Cloudflare Worker `ledger-desk-toolkit`

Deletes the Worker script, its Durable Object namespace `Counter` (`company:<company>` objects) and the Worker secret `DATABASE_URL` that goes with it.

In `venture/toolkit/cloud-afternoon/`:

```sh
node node_modules/cf/bin/cf workers delete ledger-desk-toolkit
```

Confirm it is gone: `node node_modules/cf/bin/cf workers list` shows no `ledger-desk-toolkit`.

## 2. Neon project `ledger-desk-toolkit` (id `old-wind-19435810`)

Deletes the database `neondb`, the table `notes` and the role `app_user` together.

```sh
"$FREEBUFF_BUN" x neonctl@latest projects delete old-wind-19435810
```

Confirm it is gone: `"$FREEBUFF_BUN" x neonctl@latest projects list` shows no `ledger-desk-toolkit`.

## 3. Local secret files (on my computer only, never committed)

- `venture/toolkit/cloud-afternoon/.env` (admin connection string)
- `venture/toolkit/cloud-afternoon/.dev.vars` (app_user connection string)

Delete both files after the resources above are gone. `.gitignore` already excludes them.

## 4. Kept on purpose (not a deployed resource)

- Cloudflare notification policy `Workers usage alert` (id `b02e5cd803ea414fb7a306e310717543`, `billing_usage_alert`, product `worker_requests`, limit 50,000). It costs nothing and warns if usage passes 50,000 requests. Delete it only if you want to:
  `node node_modules/cf/bin/cf alerting policies delete b02e5cd803ea414fb7a306e310717543`

## Deleted (2026-12-22, done by the AI at the founder's request)

- Cloudflare Worker `ledger-desk-toolkit`: deleted with `cf workers delete ledger-desk-toolkit --force`. Checked: `cf workers list` shows no `ledger-desk-toolkit`; `cf workers get ledger-desk-toolkit` answers "This Worker does not exist on your account"; `https://ledger-desk-toolkit.laibaaaimran.workers.dev/hello` returns HTTP 404. Its Durable Object namespace and secret went with it. (The CLI printed a warning that it could not check Container applications because Containers need the Workers Paid plan; no container was ever created for this project.)
- Neon project `old-wind-19435810` (`ledger-desk-toolkit`): deleted with `neon projects delete old-wind-19435810`. Checked: `neon projects list` shows no `ledger-desk-toolkit`. Its database, table `notes` and role `app_user` went with it.
- Local `.env` and `.dev.vars` in `venture/toolkit/cloud-afternoon/`: deleted.
- Scratch Neon project `ledger-desk-toolkit-gilsdorf` (id `delicate-sunset-76038848`): made only to run the real Dr. Gilsdorf test rounds after cleanup, then deleted with `neon projects delete delicate-sunset-76038848`. Checked: `neon projects list` shows no `ledger-desk-toolkit-gilsdorf`. Its `.env` and `.dev.vars` were deleted again too.
- Not deleted on purpose: Cloudflare notification policy `Workers usage alert` (id `b02e5cd803ea414fb7a306e310717543`). It is free and warns about usage; delete it later with the command in section 4 if wanted.
