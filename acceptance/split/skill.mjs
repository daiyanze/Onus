// Helper for the checks of split: the text of skills/split/SKILL.md, and need() that stops with one line when a rule is not stated.
import { existsSync, readFileSync } from "node:fs";

export const FILE = "skills/split/SKILL.md";
/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
export const text = existsSync(FILE) ? readFileSync(FILE, "utf8") : fail(`no ${FILE}`);
/** The text with no line breaks and single spaces, so a key phrase can wrap. */
export const flat = text.replace(/\s+/g, " ");
/** Each pattern must match the flat text; else stop and name what is missing. */
export function need(what, ...patterns) {
  for (const p of patterns) if (!p.test(flat)) fail(`${FILE} does not state ${what} (${p})`);
}
