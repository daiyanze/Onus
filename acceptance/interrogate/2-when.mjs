// The interrogate skill runs once per sprint, after onus verify passes and before merge, as a review that the
// working session cannot give; it is skipped for docs-only changes or diffs under 50 changed lines, and the report says so.
import { read, flat, need, SKILL } from "./doc.mjs";

const t = flat(read(SKILL));
need(SKILL, t, "that the checks and the code share blind spots", /blind spot/i);
need(SKILL, t, "after onus verify passes and before merge", /after `?onus verify`?[^.]*pass/i, /before[^.]*merge/i);
need(SKILL, t, "once per sprint", /once (per|for each|a) sprint/i);
need(SKILL, t, "a skip for docs-only changes", /skip[^.]*doc/i);
need(SKILL, t, "a skip under 50 changed lines", /(under|fewer than|less than) 50 (changed )?lines/i);
need(SKILL, t, "that the report says it was skipped", /skip[^.]*(report|say)|(report|say)[^.]*skip/i);
console.log("Interrogate runs once per sprint after verify passes and before merge; docs-only or under 50 lines is skipped and said.");
