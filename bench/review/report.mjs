#!/usr/bin/env node
// Joins filled grading sheets with the key and prints, per arm, known bugs
// caught and false positives as counts, and tokens. Holdout cases apart.
// usage: node bench/review/report.mjs <run folder>...
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readSheet } from "./lib.mjs";

/** Rows per arm and set (main, holdout) from run folders written by run.mjs. */
export function summarize(dirs) {
  const rows = new Map();
  for (const dir of dirs) {
    const key = JSON.parse(readFileSync(join(dir, "key.json"), "utf8"));
    for (const [id, k] of Object.entries(key)) {
      const name = `${k.arm}\t${k.holdout ? "holdout" : "main"}`;
      const row = rows.get(name) ?? { arm: k.arm, set: k.holdout ? "holdout" : "main", reviews: 0, graded: 0, known: 0, caught: 0, partial: 0, falsePositives: 0, noise: 0, tokens: 0, cases: new Set() };
      rows.set(name, row);
      row.reviews++;
      row.cases.add(k.case);
      const result = JSON.parse(readFileSync(join(dir, k.result), "utf8"));
      row.tokens += result.usage?.total ?? 0;
      const file = join(dir, "sheets", `${id}.md`);
      const s = existsSync(file) ? readSheet(readFileSync(file, "utf8")) : { graded: false };
      if (!s.graded) continue;
      row.graded++;
      for (const f of ["known", "caught", "partial", "falsePositives", "noise"]) row[f] += s[f];
    }
  }
  return [...rows.values()].sort((a, b) => a.set.localeCompare(b.set) || a.arm.localeCompare(b.arm));
}

export function format(rows) {
  const head = "| set | arm | cases | reviews (graded) | caught / known | partial | false positives | noise | tokens |";
  const lines = rows.map((r) => `| ${r.set} | ${r.arm} | ${r.cases.size} | ${r.reviews} (${r.graded}) | ${r.caught} / ${r.known} | ${r.partial} | ${r.falsePositives} | ${r.noise} | ${r.tokens} |`);
  return [head, "|---|---|---|---|---|---|---|---|---|", ...lines].join("\n");
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const dirs = process.argv.slice(2);
  if (dirs.length === 0) {
    console.log("usage: node bench/review/report.mjs <run folder>...");
    process.exit(2);
  }
  console.log(format(summarize(dirs)));
  console.log("\nOnly graded sheets count toward caught, partial, false positives and noise; tokens count every review.");
}
