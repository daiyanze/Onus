// Each finding is verified by running its command again; it is kept only when the output shows a failure that breaks
// the intent in REQUEST.md; the rest are dropped and counted, and findings with the same root cause are merged.
import { read, flat, need, SKILL } from "./doc.mjs";

const t = flat(read(SKILL));
need(SKILL, t, "that you run each finding's command again", /(rerun|run[^.]*again)[^.]*command|command[^.]*(rerun|again)/i);
need(SKILL, t, "a kept finding breaks the intent", /keep[^.]*fail[^.]*intent|keep[^.]*intent/i);
need(SKILL, t, "the dropped findings are counted", /drop[^.]*count/i);
need(SKILL, t, "that findings with the same root cause are merged", /same root cause/i);
console.log("Each finding is run again; only a failure that breaks the intent is kept; the rest are dropped and counted.");
