# Decision log

| Date | Decision | Options considered | Who decided | Why | Evidence | What would change it |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-12 | Venture: Ledger Desk (working name) | Default venture vs own idea | me | Beginner; no tested idea yet; academy recommends Ledger Desk first | Step 00 checks A-D | A tested problem of my own after step 51 |
| 2026-12-13 | Model route for the worker: a free OpenAI-shaped API (Groq or Google AI Studio), through one small provider file | Paid Anthropic key vs free Groq/Gemini key vs recorded answers only | me | No paid services; the loop, caps and trace stay the same, and the trace records which model ran | Step 2 README; docs/quratulain-zero-cost-ai-workflow.md; 4 tests pass including the provider test | A real customer's data, which needs a paid key with a spending limit and a provider that does not train on it |
| 2026-12-13 | First tiny worker: task "suggest a category for a bank line", one tool `lookupCategories` returning a made-up chart of accounts | One broad worker (whole monthly close) vs one small task vs a chat helper with no tool | me | A small task with one fact the model must look up shows the loop, the caps and the trace in one readable run | Step 2 README; made-up bakery data | A real customer's bank line in a pilot, which changes the tool's categories and its approval step |
