// level: structure
// The author's brief in skills/onus/SKILL.md (the part "## The author's brief", to the next "## " heading) has one
// item that tells the author to state a level in the first lines of each check, and names the three levels
// `surface`, `test` and `structure` in that item. SKILL.md has at most 80 lines.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail } from "./lib.mjs";

check(() => {
  const text = readFileSync(join(ROOT, "skills/onus/SKILL.md"), "utf8");
  const n = text.trimEnd().split("\n").length;
  if (n > 80) fail(`skills/onus/SKILL.md has ${n} lines; at most 80`);
  const all = text.split("\n");
  const start = all.findIndex((l) => /^## The author's brief/.test(l));
  if (start < 0) fail('skills/onus/SKILL.md has no part "## The author\'s brief"');
  const rest = all.slice(start + 1);
  const end = rest.findIndex((l) => /^## /.test(l));
  const brief = (end < 0 ? rest : rest.slice(0, end)).join("\n");
  // The items of the brief: each "- " bullet with its wrapped lines, as one line.
  const items = brief.split(/\n(?=- )/).map((b) => b.replace(/\s+/g, " ").trim()).filter((b) => b.startsWith("- "));
  const item = items.find((b) => /\blevels?\b/i.test(b) && ["surface", "test", "structure"].every((w) => new RegExp(`\\b${w}\\b`).test(b)));
  if (!item) fail(`no item of the author's brief says "level" and names surface, test and structure (${items.length} items; items with "level": ${items.filter((b) => /\blevels?\b/i.test(b)).length})`);
  if (!/\bfirst lines?\b|\bline [1-5]\b|\btop of\b|\bfirst \w+ lines\b/i.test(item)) fail(`the item of the author's brief on the level does not say where the check states it (its first lines): ${item}`);
  return `the author's brief has the item on the level (surface, test, structure, in the first lines), and SKILL.md has ${n} lines (at most 80)`;
});
