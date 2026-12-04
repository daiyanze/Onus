// "The author's brief says when to save one: a criterion that a person
// judges by sight." A text check on skills/onus/SKILL.md, section "The
// author's brief": it names $ONUS_PICTURES and speaks of sight.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const rel = "skills/onus/SKILL.md";
const path = join(process.env.ONUS_ROOT || process.cwd(), rel);
if (!existsSync(path)) { console.error(`fixture error: ${rel} is missing`); process.exit(2); }
const all = readFileSync(path, "utf8").split("\n");
const start = all.findIndex((l) => /^#+\s.*author.s brief/i.test(l));
if (start < 0) { console.error(`fixture error: ${rel} has no heading for the author's brief`); process.exit(2); }
const rest = all.slice(start + 1);
const end = rest.findIndex((l) => /^#+\s/.test(l));
const brief = (end < 0 ? rest : rest.slice(0, end)).join(" ");
const needs = {
  "the folder $ONUS_PICTURES": /ONUS_PICTURES/,
  "when to save a picture (a word such as sight, see, look, eye, visual)": /\b(sight|sees?|seen|looks?|eyes?|visual\w*|appearance)\b/i,
};
const missing = Object.entries(needs).filter(([, re]) => !re.test(brief)).map(([k]) => k);
if (missing.length) { console.error(`not met: the author's brief in ${rel} does not name: ${missing.join("; ")}`); process.exit(1); }
console.log(`ok: the author's brief in ${rel} names $ONUS_PICTURES and says it is for what a person judges by sight`);
