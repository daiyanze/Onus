// level: structure
// Structure: in skills/onus/SKILL.md, the part "## The author's brief" has one item (a line that starts with
// "- ", with the lines that continue it) that says "level" and names `surface`, `test` and `structure`, with the
// words "first lines". SKILL.md has at most 80 lines.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail } from "./lib.mjs";

check(() => {
  const text = readFileSync(join(ROOT, "skills/onus/SKILL.md"), "utf8");
  const n = text.trimEnd().split("\n").length;
  if (n > 80) fail(`skills/onus/SKILL.md has ${n} lines; at most 80`);
  const m = /^## The author's brief\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text);
  if (!m) fail(`skills/onus/SKILL.md has no part "## The author's brief"`);
  const items = m[1].split(/\n(?=- )/).filter((x) => x.startsWith("- ")).map((x) => x.replace(/\s+/g, " "));
  const item = items.find((x) => /\blevels?\b/i.test(x) && /\bsurface\b/.test(x) && /\btest\b/.test(x) && /\bstructure\b/.test(x) && /\bfirst lines?\b/i.test(x));
  if (!item) fail(`no item of the author's brief says that a check states its level (surface, test or structure) in its first lines`);
  return `SKILL.md has ${n} lines (at most 80), and the author's brief says: ${item.slice(0, 160)}`;
});
