# Architecture: Ledger Desk

## Four layers (Universal AI Application)

### Layer 1: Two faces

| Face | What it does | Step | Status |
| --- | --- | --- | --- |
| Standalone AI Worker (Pi Durable) | One Durable Object per conversation; runs the monthly close as a durable process; WhatsApp channel (step 20); signed links; email; site | 18, 19, 20, 29 | slice |
| MCP connector + apps | Same Worker, same core; reached through Claude and ChatGPT; tools, resources, MCP App screens, long work, skills over MCP | 21, 22, 23, 38, 39, 40 | slice (connector) / later (apps) |

Both faces call one shared core. No rule is duplicated between them.

### Layer 2: Product core

| Part | What it is | Step | Status |
| --- | --- | --- | --- |
| Tool layer | One set of tools (record_expense, ask_books, etc.) | 18, 21 | slice |
| Skills | Agent Skills (SKILL.md) for the close process | 4, 39 | slice |
| Role contract | Owner, manager, accountant; checked in code | 20, 30 | slice |
| Approvals | By signed link and on a screen in Claude or ChatGPT | 20, 22, 23 | slice |
| Memory | Remembers but never decides; pgvector in Neon | 32 | later |
| Screens | MCP App screens (generative UI) | 38 | later |
| Paid check | Stripe test mode | 37 | later |
| Model router | AI Gateway to any model | 35 | later |
| KSoR | Expert's approved rules in venture/ksor/ (20 rules, step 8) | 8, 18 | slice |
| SSoR | One append-only case file per matter (matters + case_records) | 19 | slice |
| DSoR | Governed door: one port in src/dsor/, swappable adapters (native-neon first, then fake, then QuickBooks/Xero) | 18, 45 | slice (native + fake) / later (external) |

### Layer 3: Trust

| Part | What it is | Step | Status |
| --- | --- | --- | --- |
| Better Auth sign-in and roles | Organization plugin, tables in Neon | 20 | slice |
| Tenant module | Company from signed-in user, forced RLS | 5, 20, 30 | slice |
| Audit log | Every action recorded | 30 | slice |
| Security review | Red team, tenant isolation tests | 24, 30 | slice (24) / slice (30) |
| Evals | Vitest (code) + Promptfoo (AI behaviour) | 6, 16, 24, 32, 34 | slice |

### Layer 4: Data and infrastructure

| Part | What it is | Step | Status |
| --- | --- | --- | --- |
| Neon Postgres + pgvector | Records, memory, usage; forced RLS | 5, 18, 32 | slice |
| Durable Objects | One per conversation (Pi Durable) | 16, 18 | slice |
| Workflows + Queues | Business processes, async work | 19, 29 | slice (19) / later (29) |
| Cloudflare Workers | Runtime | 5, 18 | slice |
| AI Gateway | Model access, any model | 35 | later |
| Stripe | Payments | 37 | later |
| Customer systems (QuickBooks, Xero) | Reached only through the DSoR door | 45 | later |

## Book's six layers (channels, runtime, memory, KSoR, SSoR, DSoR)

| Book layer | Ledger Desk equivalent |
| --- | --- |
| Channels (connect) | Face 1: WhatsApp, signed links, email, site. Face 2: Claude, ChatGPT (MCP connector + apps). |
| Runtime (executes) | Pi Durable in Durable Objects; Workflows for long jobs; Queues for async. |
| Memory (remembers) | Neon with pgvector; case files (SSoR); memory that remembers but never decides. |
| KSoR (knows) | Expert's approved rules in venture/ksor/ (20 rules from step 8). Cited by document and version. Only admitted documents reach the worker. |
| SSoR (tracks) | One append-only case file per matter (matters + case_records). Each claim has an origin (observed, confirmed, reported, inferred) and two times. Corrections supersede. Decisions recorded before the action with KSoR versions relied on. |
| DSoR (acts) | Governed door: one port in src/dsor/, swappable adapters. Every action passes identity, tenant, authority (re-checked in DB), permission (denied by default), idempotency, fresh state, controls from KSoR policies, decision recorded before answer, refusals included, intent record before side effect, OUTCOME_UNKNOWN settled by reconciliation. Money as exact decimals. |

## Ownership line

Everything below the channels is ours. The host AI apps (Claude, ChatGPT) own the chat and the model. We own the faces, the core, trust and data. The DSoR door is the boundary: customer systems are reached only through it.

## Three records

- **KSoR:** The expert's approved rules. 20 rules in venture/ksor/knowledge/rules/, approved by the founder under the no-human-expert route. The slice uses rules 1-20 for categorization, matching and close sign-off. Cited by document and version.
- **SSoR:** One case file per matter. For the monthly close: one case file per shop per month. Holds episodes (transactions in), claims (categorized lines), decisions (close approved or not). Each claim has an origin and two times.
- **DSoR:** The governed door. Operations: read transactions, post entries, close period. Checks: identity, tenant, authority, permission, idempotency, fresh state, controls, decision before answer. Adapter for the slice: native-neon (our own Neon store). Customer systems (QuickBooks, Xero) may come later via adapters.
