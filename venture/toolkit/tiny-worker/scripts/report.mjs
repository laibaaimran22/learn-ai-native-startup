// Turns the two Promptfoo result files into eval-report.md.
// Run: bun run report (after bun run eval and bun run eval:heldout)
import { readFileSync, writeFileSync } from "node:fs";
import { PRICES_BY_MODEL } from "../src/pricing.ts";

const root = new URL("../", import.meta.url);
const readJson = (rel) => JSON.parse(readFileSync(new URL(rel, root), "utf8"));
const loadCases = () =>
  readFileSync(new URL("golden/cases.jsonl", root), "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

const cases = loadCases();
const byId = new Map(cases.map((c) => [c.id, c]));

function rowsFrom(results, split) {
  return results.results.results.map((r) => {
    const id = r.testCase.vars.case_id;
    const c = byId.get(id);
    const label = r.provider?.label ?? r.provider?.id ?? "unknown";
    const usage = r.response?.tokenUsage ?? { prompt: 0, completion: 0 };
    const price = PRICES_BY_MODEL[label];
    const costUsd = price ? (usage.prompt * price.input + usage.completion * price.output) / 1_000_000 : null;
    const comps = r.gradingResult?.componentResults ?? [];
    const codeCheck = comps[0];
    const judge = comps[1];
    const judgeText = judge?.reason ? String(judge.reason).replace(/\s+/g, " ").trim() : null;
    const grade = judgeText?.match(/^(sound|weak|wrong)\b/i)?.[1]?.toLowerCase() ?? null;
    return {
      split,
      id,
      kind: c?.kind ?? "?",
      input: r.testCase.vars.bankLine,
      expected: r.testCase.vars.expected,
      expectedName: c?.expected_name ?? "",
      model: label,
      answer: r.response?.output ?? null,
      error: r.response?.error ?? null,
      inputTokens: usage.prompt,
      outputTokens: usage.completion,
      costUsd,
      codePass: codeCheck?.pass === true,
      codeReason: codeCheck?.reason ? String(codeCheck.reason).trim() : null,
      reasonPass: judge?.pass === true,
      grade,
      judgeText,
      passed: r.success === true,
      stoppedBy: r.response?.metadata?.stoppedBy ?? null,
    };
  });
}

const main = readJson("eval/main-results.json");
const held = readJson("eval/heldout-results.json");
const rows = [...rowsFrom(main, "main"), ...rowsFrom(held, "held-out")];

const modelOrder = (main.config?.providers ?? []).map((p) => p.label ?? p.id);

function aggregate(split, model) {
  const set = rows.filter((r) => r.split === split && r.model === model);
  const cost = set.reduce((sum, r) => sum + (r.costUsd ?? 0), 0);
  return {
    n: set.length,
    codeRight: set.filter((r) => r.codePass).length,
    reasonSound: set.filter((r) => r.reasonPass).length,
    passed: set.filter((r) => r.passed).length,
    errors: set.filter((r) => r.error).length,
    cost,
    avgCost: set.length > 0 ? cost / set.length : 0,
  };
}

const fmtUsd = (v) => (v === null ? "n/a" : "$" + v.toFixed(6));
const cell = (text) => String(text ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const lines = [];

lines.push("# Eval report: Ledger Desk tiny worker");
lines.push("");
lines.push(`Generated: ${new Date().toISOString().slice(0, 10)} from \`eval/main-results.json\` and \`eval/heldout-results.json\`.`);
lines.push("");
lines.push("Run again:");
lines.push("");
lines.push("```bash");
lines.push("bun run eval          # 15 cases the founder can look at, both models");
lines.push("bun run eval:heldout  # 5 held-out cases, both models");
lines.push("bun run report        # writes eval-report.md");
lines.push("```");
lines.push("");
lines.push("## What is measured");
lines.push("");
lines.push("- **Category (code check):** the worker's `CODE:` line must equal the expected code exactly. A separate JavaScript assertion reads it.");
lines.push("- **Reason (judge):** a model judge grades only the `REASON:` line for its code as sound, weak or wrong, and passes only sound. It uses the chart and the bank line in its rubric.");
lines.push("- **Held-out cases** are never looked at while improving the worker, so their score is reported separately.");
lines.push("");
lines.push("## Models and prices");
lines.push("");
lines.push("| Model | Input, per 1M tokens | Output, per 1M tokens |");
lines.push("| --- | --- | --- |");
for (const model of modelOrder) {
  const p = PRICES_BY_MODEL[model];
  lines.push(`| ${model} | $${p ? p.input.toFixed(2) : "?"} | $${p ? p.output.toFixed(2) : "?"} |`);
}
lines.push("");
lines.push("Prices read on 22 December 2026 from https://aistudio.google.com/docs/pricing (paid tier list). Both models also have a free tier, so this run spent $0 in money. The costs below price the tokens at the paid rates, so the cost per job is what a paying customer would cover.");
lines.push("");
lines.push("The judge was `gemini-3.5-flash-lite` on its free tier. Judge tokens are not part of the worker's cost per job. Free-tier limit on 22 December 2026: the stronger models (`gemini-3.5-flash`, `gemini-3.6-flash`, `gemini-3.8-flash`) answered 503 UNAVAILABLE, and the `gemini-2.5` models are retired for new users. So the judge shares a model with the main worker. Honest limit: a judge from the same family can share the worker's blind spots.");
lines.push("");
lines.push("## Score");
lines.push("");
lines.push("| Split | Model | Cases | Category right (code) | Reason sound (judge) | Passed both | Cost per job | Total cost | Errors |");
lines.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
for (const split of ["main", "held-out"]) {
  for (const model of modelOrder) {
    const a = aggregate(split, model);
    lines.push(
      `| ${split} | ${model} | ${a.n} | ${a.codeRight}/${a.n} | ${a.reasonSound}/${a.n} | ${a.passed}/${a.n} | ${fmtUsd(a.avgCost)} | ${fmtUsd(a.cost)} | ${a.errors} |`,
    );
  }
}
lines.push("");
lines.push("## What failed");
lines.push("");
for (const split of ["main", "held-out"]) {
  for (const model of modelOrder) {
    const failed = rows.filter((r) => r.split === split && r.model === model && !r.passed);
    lines.push(`### ${split}, ${model}: ${failed.length} failed`);
    lines.push("");
    if (failed.length === 0) {
      lines.push("No failures.");
      lines.push("");
      continue;
    }
    for (const r of failed) {
      lines.push(`- **${r.id}** (${r.kind}) \`${cell(r.input)}\``);
      if (r.error) {
        lines.push(`  - Error: ${cell(r.error).slice(0, 300)}`);
      } else {
        lines.push(`  - Worker answer: ${cell(r.answer)}`);
        lines.push(`  - Right answer: ${r.expected} (${r.expectedName})`);
        lines.push(`  - Code check: ${r.codePass ? "pass" : "fail"} - ${cell(r.codeReason)}`);
        lines.push(
          `  - Reason judge: ${r.reasonPass ? "pass" : "fail"}${r.grade ? ` (${r.grade})` : ""} - ${cell(r.judgeText ?? "")}`,
        );
      }
    }
    lines.push("");
  }
}
lines.push("## Cost of every case");
lines.push("");
lines.push("| Split | Case | Kind | Model | Input tokens | Output tokens | Cost (paid rates) |");
lines.push("| --- | --- | --- | --- | --- | --- | --- |");
for (const split of ["main", "held-out"]) {
  for (const r of rows.filter((x) => x.split === split).sort((a, b) => a.id.localeCompare(b.id) || a.model.localeCompare(b.model))) {
    lines.push(`| ${r.split} | ${r.id} | ${r.kind} | ${r.model} | ${r.inputTokens} | ${r.outputTokens} | ${fmtUsd(r.costUsd)} |`);
  }
}
lines.push("");
lines.push("## Judge grades");
lines.push("");
lines.push("| Model | sound | weak | wrong | no grade |");
lines.push("| --- | --- | --- | --- | --- |");
for (const model of modelOrder) {
  const set = rows.filter((r) => r.model === model);
  const count = (g) => set.filter((r) => r.grade === g).length;
  const none = set.filter((r) => r.grade === null).length;
  lines.push(`| ${model} | ${count("sound")} | ${count("weak")} | ${count("wrong")} | ${none} |`);
}
lines.push("");

await writeFileSync(new URL("eval-report.md", root), lines.join("\n"));
console.log("Wrote eval-report.md");
