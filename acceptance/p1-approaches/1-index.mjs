// Criterion 1: skills/onus/approaches/INDEX.md has one line for each
// approach file in skills/onus/approaches/, and that line holds the
// approach's name and the text of its `When` part. No two lines name the
// same approach, and no line names an approach that has no file.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { APPROACHES, ROOT, check, fail, parts, plain } from "./lib.mjs";

const bare = (s) => plain(s).replace(/[.;:,]+$/, "");

check(() => {
  const dir = join(ROOT, APPROACHES);
  if (!existsSync(dir)) fail(`${APPROACHES}/ is not there`);
  const index = join(dir, "INDEX.md");
  if (!existsSync(index)) fail(`${APPROACHES}/INDEX.md is not there`);
  const names = readdirSync(dir).filter((f) => f.endsWith(".md") && !["INDEX.md", "TEMPLATE.md"].includes(f)).map((f) => f.slice(0, -3)).sort();
  if (!names.includes("text-to-checks")) fail(`${APPROACHES}/text-to-checks.md is not there (found: ${names.join(", ") || "no approach"})`);

  const rows = readFileSync(index, "utf8").split("\n").filter((r) => r.trim());
  const word = (name) => new RegExp(`(^|[^\\w-])${name.replace(/[-]/g, "\\-")}([^\\w-]|$)`);
  for (const name of names) {
    const when = parts(readFileSync(join(dir, `${name}.md`), "utf8")).When;
    if (!when || !when.trim()) fail(`${name}.md has no \`## When\` part with text, so the index cannot hold it`);
    const hits = rows.filter((r) => word(name).test(r));
    if (hits.length === 0) fail(`INDEX.md has no line that names the approach ${name}`);
    if (hits.length > 1) fail(`INDEX.md has ${hits.length} lines that name ${name}; wanted one`);
    if (!plain(hits[0]).includes(bare(when))) fail(`the INDEX.md line for ${name} does not hold its When ("${when.trim().replace(/\s+/g, " ")}"): got "${hits[0].trim()}"`);
  }
  // A line that looks like an entry (a list item or a table row) names an approach that has a file.
  for (const r of rows.filter((r) => /^\s*([-*]|\d+[.)]|\|)/.test(r) && !/^\s*\|[\s|:-]+\|?\s*$/.test(r))) {
    if (!names.some((n) => word(n).test(r)) && !/\bname\b/i.test(r)) fail(`INDEX.md has an entry that names no approach file in ${APPROACHES}/: "${r.trim()}"`);
  }
  return `${APPROACHES}/INDEX.md has one line for each of the ${names.length} approach files (${names.join(", ")}), each with its name and the text of its When`;
});
