// Helper for the checks of redo-skills: the text of a skill, flat (single spaces), and fail() with one line.
import { existsSync, readFileSync } from "node:fs";

/** Stop with exit 1 and one line. */
export function fail(line) { console.log(line); process.exit(1); }
/** The text of `file` with no line breaks and single spaces, so a key phrase can wrap. */
export const flat = (file) => (existsSync(file) ? readFileSync(file, "utf8") : fail(`no ${file}`)).replace(/\s+/g, " ");
/** The sentences of `file` (split at ". " and line ends of a list item). */
export const sentences = (file) => flat(file).split(/(?<=\.)\s+|\s(?=\d+\.\s|-\s)/);
