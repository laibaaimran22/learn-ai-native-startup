# Data permission: Ledger Desk

## What data the slice touches

- Bank transaction lines (date, amount, description, reference).
- Receipt photos (uploaded by the owner).
- Cash sales entries (amount, date, description).
- Categorized entries (category, confidence, source rule).
- Month-end reports (cash position, P&L).
- Owner's name and contact (for signed links and approvals).

## Where it is stored

- Neon Postgres (production branch), with forced row-level security per company.
- Receipt photos in Cloudflare R2 (as evidence, referenced by ID).
- Session state in Durable Objects (Pi Durable, SQLite storage).

## Who can see it

- The signed-in owner and their assigned roles (manager, accountant).
- The founder (for support, with the owner's permission).
- No one else. Forced RLS ensures company isolation.

## How long it is kept

- Active data: as long as the company's account is active.
- Receipts: retained as evidence for the retention period required by the owner's jurisdiction.
- Session state: retained for the conversation's lifetime; can be deleted on request.

## Permission request (to send to pilot customers)

---

Subject: Permission to use your shop's data for Ledger Desk

Dear [name],

I am building Ledger Desk, a tool that helps small shops keep their books. To build and test it, I need your permission to use made-up copies of your shop's data (bank lines, receipts, sales) for the next three months.

What I will do:
- Use the data only to build and test the tool.
- Never share it with anyone else.
- Delete all copies by [date] unless you ask me to keep them.
- Never use your real business name or contact details in any file or demo.

What I will not do:
- Use your real data in any demo or presentation.
- Share it with any third party.
- Keep it after the pilot ends.

Please reply with "I agree" or "I don't agree" by [date].

Thank you,
[name]

---

## Redacted replies

(Space for redacted copies of pilot customers' written permission. Never write a customer's name here; use a code like P1, P2, etc.)
