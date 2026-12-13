// Helper for the skill checks of auto-trial-fixes: the flat text of a skill, a part of it, need() and fail().
import { existsSync, readFileSync } from "node:fs";

/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
/** The text of `file` with no line breaks and single spaces, so that a key phrase can wrap. */
export const flat = (file) => (existsSync(file) ? readFileSync(file, "utf8") : fail(`no ${file}`)).replace(/\s+/g, " ");
/** The part of `text` from `start` to the next `end` (regular expressions); stop when there is none. */
export const part = (file, text, start, end) => new RegExp(`${start.source}(.*?)(?=${end.source}|$)`).exec(text)?.[1] ?? fail(`${file}: no part that starts with ${start}`);
/** Each pattern must match `text`; else stop and name what is missing. */
export function need(file, text, what, ...patterns) {
  for (const p of patterns) if (!p.test(text)) fail(`${file} does not state ${what} (${p})`);
}
