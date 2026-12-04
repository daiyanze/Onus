// skills/onus/SKILL.md is 80 lines at most, and its section "The author's
// brief" names COVERAGE.md and the two marks, `not covered` and `not verified`.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const rel = "skills/onus/SKILL.md";
const path = join(process.env.ONUS_ROOT || process.cwd(), rel);
const fail = (m) => { console.error(`not met: ${m}`); process.exit(1); };
if (!existsSync(path)) { console.error(`fixture error: ${rel} is missing`); process.exit(2); }
const all = readFileSync(path, "utf8").trimEnd().split("\n");
const start = all.findIndex((l) => /^#+\s.*author.s brief/i.test(l));
if (start < 0) { console.error(`fixture error: ${rel} has no heading for the author's brief`); process.exit(2); }
if (all.length > 80) fail(`${rel} has ${all.length} lines; 80 at most`);
const rest = all.slice(start + 1);
const end = rest.findIndex((l) => /^#+\s/.test(l));
const brief = (end < 0 ? rest : rest.slice(0, end)).join(" ").replace(/\s+/g, " ");
const needs = { "the file COVERAGE.md": /COVERAGE\.md/, "the mark `not covered`": /not covered/i, "the mark `not verified`": /not verified/i };
const missing = Object.entries(needs).filter(([, re]) => !re.test(brief)).map(([k]) => k);
if (missing.length) fail(`the author's brief in ${rel} does not name: ${missing.join("; ")}`);
console.log(`ok: ${rel} has ${all.length} lines (80 at most) and its author's brief names COVERAGE.md, \`not covered\` and \`not verified\``);
