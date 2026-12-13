// The checks skill: the first comment lines of a check are shown to the person as is, so they say only what the check
// proves; a check does not pin a count, a date or an exact output format that a later change or a project test can break.
import { flat, need } from "./skill.mjs";

const FILE = "skills/checks/SKILL.md", text = flat(FILE);
need(FILE, text, "that the first comment lines are shown to the person as is", /first comment lines[^.]*shown to the person as is/i);
need(FILE, text, "that they say only what the check proves", /only what the check proves/i);
need(FILE, text, "that a check does not pin a count, a date or an exact output format", /not pin[^.]*count[^.]*date[^.]*exact output format/i);
need(FILE, text, "why: a later change or a project test can break it", /later change[^.]*project test[^.]*break/i);
console.log("The checks skill says: the first comment lines are shown as is, and a check pins no count, date or exact output format.");
