// Criterion 5: `Do not`: the parts of the source that are not taken, each
// with its reason. `Source`: pstack `refactoring` (`cursor/plugins` at
// `a0ddd1a`), for the order of the steps only. No text of the source is
// copied. Proved: `Do not` has list items, and each has a reason (a second
// sentence, or "because", "since", "so", a colon or a semicolon after its
// first words); `Source` names pstack, `refactoring`, `cursor/plugins`,
// `a0ddd1a`, and the order of the steps; and the file holds no run of 8
// words from the pstack files (compared by hash: pstack-shingles.json,
// made from cursor/plugins at a0ddd1a for sprint plan-r8). See
// COVERAGE.md for what a text check cannot see.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FILE, check, fail, fixture, flat, items, part, sentences, shipped } from "./lib.mjs";

check(() => {
  let data;
  try { data = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "pstack-shingles.json"), "utf8")); } catch { fixture("pstack-shingles.json is missing or broken"); }
  if (!/refactoring/.test(data.source) || !/a0ddd1a/.test(data.source) || !(data.shingles?.length > 100)) fixture("pstack-shingles.json is not made from the pstack playbook refactoring at a0ddd1a");
  const text = shipped();
  const not = items(part(text, "Do not"));
  if (!not.length) fail(`the Do not part of ${FILE} has no list item`);
  const bare = not.filter((s) => sentences(s).length < 2 && !/\b(because|since|so|as)\b|[:;]\s|\s[-–—]\s/i.test(s.split(" ").slice(3).join(" ")));
  if (bare.length) fail(`${bare.length} of ${not.length} items of Do not have no reason: "${bare[0]}"`);
  const source = flat(part(text, "Source"));
  const lacks = [["pstack", /pstack/i], ["refactoring", /\brefactoring\b/], ["cursor/plugins", /cursor\/plugins/], ["a0ddd1a", /\ba0ddd1a\b/], ["the order of the steps", /\border\b/i], ["the steps", /\bsteps?\b/i]].filter(([, re]) => !re.test(source)).map(([w]) => w);
  if (lacks.length) fail(`Source does not name: ${lacks.join(", ")}. It says: "${source}"`);
  const known = new Set(data.shingles);
  const words = text.toLowerCase().match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g) ?? [];
  const copied = [];
  for (let i = 0; i + data.words <= words.length; i++) {
    const run = words.slice(i, i + data.words).join(" ");
    if (known.has(createHash("sha1").update(run).digest("hex").slice(0, 12))) copied.push(run);
  }
  if (copied.length) fail(`${copied.length} runs of ${data.words} words of ${FILE} are in the pstack files, first: "${copied[0]}"`);
  return `Do not of ${FILE} has ${not.length} items, each with a reason; Source names pstack refactoring, cursor/plugins at a0ddd1a, and the order of the steps; the ${words.length} words of the file hold no run of ${data.words} words from pstack`;
});
