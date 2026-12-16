// Helper for the checks of conflict-resolved: the text of a skill on one line, and a stop with one line.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.env.ONUS_ROOT ?? process.cwd();
/** The text of skills/<name>/SKILL.md, with each run of white space as one space. */
export const skill = (name) => readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8").replace(/\s+/g, " ");
/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
