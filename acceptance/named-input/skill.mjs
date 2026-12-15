// Helper for the checks of named-input: the text of a skill, and a stop with one line.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.env.ONUS_ROOT ?? process.cwd();
/** The raw text of skills/<name>/SKILL.md. */
export const raw = (name) => readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8");
/** Each run of white space as one space. */
export const flat = (s) => s.replace(/\s+/g, " ");
/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
