# Solution concept: Ledger Desk (version 2)

## Version history

| Version | Date | What changed | Why |
| --- | --- | --- | --- |
| 1 | 2026-12-22 | First concept: the one-paragraph solution, the one core interaction, what the prop leaves out, what would change the concept. | Idea stage: name the one exchange the solution depends on before building anything else. |
| 2 | 2026-12-28 | The question screen explains itself: one plain-language line under each amount, a line saying why these three transactions are shown, and the screen in Urdu. | Five sessions with the prop: four of five people (P1, P2, P3, P5) were confused by the screen's words and numbers, though all five answered in one tap and closed the month. Evidence: `venture/evidence/prototype-sessions.md`. |

## The solution in one paragraph

Ledger Desk keeps the books for an independent shop with one to three outlets and closes them by the fifth working day of each month. The owner connects their bank and receipts once. During the month the tool categorizes transactions and flags the few it is not sure about. At month end it shows the owner this month's cash position before the month closes, and asks a short set of questions to resolve the unclear items. A bookkeeper or the owner checks the result. It is sold as software the customer runs, not as finished work.

## The one core interaction

The owner opens the prop on their phone, sees this month's cash position and three unclear transactions, answers each in one tap, and watches the month close with a summary.

In version 2, each of the three unclear transactions explains itself in plain words, in the owner's language (Urdu): one line under the amount says what the amount is and what the question asks. The top of the card says why these three transactions are shown.

This is the exchange the whole solution depends on. If an owner cannot do it in about a minute, the month will not close on time and nothing behind it (reports, exports, accountant review) matters.

## What the five sessions showed

Evidence: `venture/evidence/prototype-sessions.md`.

- The one-tap answers, the three questions and the close worked: all five people used them without help.
- The screen's words and numbers did not explain themselves: P1 did not know what the amounts showed; P2 did not understand the option buttons at first and asked how the amounts were worked out; P3 could not read the English text; P5 said some things are mixed up.
- The prop did not say why only these three transactions appear (P3 asked).

When the question screen is built again (a second prop or the MVP), it is watched with the same task again.

## What the prop leaves out on purpose

- Sign-in and accounts.
- Any real bank or receipt connection.
- Real customer data (only synthetic transactions).
- A second screen beyond the one interaction.
- Settings, history, multi-shop switching.
- Accountant review and sign-off.
- Exports, payments, and pricing.

The prop shows only the one exchange, on made-up data, so that five owners can be watched using it. Everything else is MVP work, and is not built until the evidence says the core interaction works.

## What would change this concept

- Owners get stuck at the same point in the three questions. (Seen on the words and numbers: four of five; see version 2.)
- Owners ignore the cash position and jump straight to the questions, or the other way round.
- Owners ask for something the prop does not support (for example, editing a category, or seeing last month). (Not seen: nobody tried this.)
- Owners refuse to answer on a phone, or want it on paper. (Not seen.)

Any of these, seen in two or more of the five sessions, means a change to this concept before any MVP work.

Requests that were said, not done, and are not in the concept yet: an example with each option (P2), testing with real data (P5), more variety (P4).

## Version 1 (kept for the record)

The version 1 core interaction read: "The owner opens the prop on their phone, sees this month's cash position and three unclear transactions, answers each in one tap, and watches the month close with a summary." It had no plain-language line under each amount, no line saying why the three transactions are shown, and no Urdu.
