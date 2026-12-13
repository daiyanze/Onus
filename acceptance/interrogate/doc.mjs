// Helper for the checks of interrogate: read a file, flatten its spaces, and need() that stops with one line.
import { existsSync, readFileSync } from "node:fs";

/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
/** The text of a file; stop when it is absent. */
export const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : fail(`no ${file}`));
/** The text with no line breaks and single spaces, so that a key phrase can wrap; a dot inside a name (SKILL.md) becomes "·". */
export const flat = (t) => t.replace(/\s+/g, " ").replace(/(?<=\w)\.(?=\w)/g, "·");
/** Each pattern must match the text; else stop and name what is missing. */
export function need(file, t, what, ...patterns) {
  for (const p of patterns) if (!p.test(t)) fail(`${file} does not state ${what} (${p})`);
}
/** The interrogate skill. */
export const SKILL = "skills/interrogate/SKILL.md";
