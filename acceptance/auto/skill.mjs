// Helper for the checks of auto: the text of skills/auto/SKILL.md with single spaces, and need() that stops with one line.
import { existsSync, readFileSync } from "node:fs";

export const FILE = "skills/auto/SKILL.md";
/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
export const text = existsSync(FILE) ? readFileSync(FILE, "utf8") : fail(`no ${FILE}`);
/** The text with no line breaks and single spaces, so that a key phrase can wrap. */
export const flat = text.replace(/\s+/g, " ");
/** Each pattern must match the flat text; else stop and name what is missing. */
export function need(what, ...patterns) {
  for (const p of patterns) if (!p.test(flat)) fail(`${FILE} does not state ${what} (${p})`);
}
