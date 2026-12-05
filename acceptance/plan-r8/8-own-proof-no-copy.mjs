// Criterion: for each of the five new approaches the Proof part is new work;
// only the order of the steps comes from pstack; no text is copied. Proved:
// each of root-cause, refactor, investigate, perf, prototype has Steps and a
// Proof, and names its pstack playbook as its source; and no line that the
// work adds to the plan holds a run of 8 words from the pstack files that the
// request names (compared by hash: pstack-shingles.json, made from
// cursor/plugins at a0ddd1a).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { addedLines, definition, fail, fixture, ok, plan, section } from "./lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
let data;
try { data = JSON.parse(readFileSync(join(here, "pstack-shingles.json"), "utf8")); } catch { fixture("pstack-shingles.json is missing or broken"); }
const known = new Set(data.shingles);

const s = section(plan(), "Approaches");
if (!s) fail('the plan has no section "## Approaches"');
const sources = { "root-cause": "bug-fix", refactor: "refactoring", investigate: "investigation", perf: "perf-issue", prototype: "prototype" };
const faults = [];
for (const [name, book] of Object.entries(sources)) {
  const d = definition(s, name);
  if (!d) { faults.push(`\`${name}\` is not defined`); continue; }
  if (!/\bSteps\b/.test(d) || !/\bProof\b/.test(d)) faults.push(`\`${name}\` lacks its Steps or its Proof part`);
  if (!/pstack/i.test(d) || !d.includes(book)) faults.push(`\`${name}\` does not name its source, pstack \`${book}\``);
}

const words = (t) => t.toLowerCase().match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g) ?? [];
const copied = [];
const w = words(addedLines().join("\n"));
for (let i = 0; i + data.words <= w.length; i++) {
  const g = w.slice(i, i + data.words).join(" ");
  if (known.has(createHash("sha1").update(g).digest("hex").slice(0, 12))) copied.push(g);
}
if (copied.length) faults.push(`${copied.length} runs of ${data.words} words are copied from pstack, first: "${copied[0]}"`);
if (faults.length) fail(faults.join(" | "));
ok(`the five new approaches each have Steps, a Proof and a pstack source; the ${w.length} added words hold no run of ${data.words} words from pstack`);
