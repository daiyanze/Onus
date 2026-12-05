// Criterion 6, second half: the Source part names pstack `investigation`
// in `cursor/plugins` at `a0ddd1a`, and says it gives the order of the
// steps. No text of the source is copied: no run of 8 words of the file is
// a run of 8 words of the pstack files (compared by hash with
// pstack-shingles.json, made from cursor/plugins at a0ddd1a; no network).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FILE, approach, check, fail, fixture, lacks, plain } from "./lib.mjs";

const TERMS = [
  ["pstack", /\bpstack\b/],
  ["investigation", /\binvestigation\b/],
  ["cursor/plugins", /cursor\/plugins/],
  ["a0ddd1a", /\ba0ddd1a\b/],
  ["the order of the steps", /\border\b[\s\S]*\bsteps\b|\bsteps\b[\s\S]*\border\b/],
];

check(() => {
  let data;
  try { data = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "pstack-shingles.json"), "utf8")); } catch { fixture("pstack-shingles.json is missing or broken"); }
  if (!(data.words > 0) || !(data.shingles?.length > 100)) fixture("pstack-shingles.json holds no shingles");
  const { text, parts } = approach("Source");
  const missing = lacks(plain(parts.Source), TERMS);
  if (missing.length) fail(`the Source part of ${FILE} does not name: ${missing.join("; ")} (it says: "${plain(parts.Source)}")`);

  const known = new Set(data.shingles);
  const w = text.toLowerCase().match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g) ?? [];
  const copied = [];
  for (let i = 0; i + data.words <= w.length; i++) {
    const run = w.slice(i, i + data.words).join(" ");
    if (known.has(createHash("sha1").update(run).digest("hex").slice(0, 12))) copied.push(run);
  }
  if (copied.length) fail(`${copied.length} runs of ${data.words} words in ${FILE} are copied from pstack, first: "${copied[0]}"`);
  return `the Source part of ${FILE} names pstack investigation (cursor/plugins at a0ddd1a) for the order of the steps, and the ${w.length} words of the file hold no run of ${data.words} words from pstack`;
});
