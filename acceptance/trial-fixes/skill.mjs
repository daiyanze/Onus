// Helper for the skill checks of trial-fixes: the text of a skill with single spaces, a part of it, and need().
import { existsSync, readFileSync } from "node:fs";
import { fail } from "./repo.mjs";

/** The text of `file` with no line breaks and single spaces, so that a key phrase can wrap. */
export const flat = (file) => (existsSync(file) ? readFileSync(file, "utf8") : fail(`no ${file}`)).replace(/\s+/g, " ");
/** The part of `text` from `start` to `end` (regular expressions); stop when there is none. */
export const part = (file, text, start, end) => new RegExp(`${start.source}(.*?)(?=${end.source})`).exec(text)?.[1] ?? fail(`${file}: no part from ${start} to ${end}`);
/** Each pattern must match `text`; else stop and name what is missing. */
export function need(file, text, what, ...patterns) {
  for (const p of patterns) if (!p.test(text)) fail(`${file} does not state ${what} (${p})`);
}
