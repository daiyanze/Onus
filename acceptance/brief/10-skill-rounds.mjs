// The brief skill says how to polish the same brief in more rounds: /brief again on the same name runs `onus brief <name>` (the
// next round); it shows the prompt (`--prompt`) and asks first what is not right yet; it says what changed since the last round;
// the rounds go on until the person says the prompt is the best; after the plan commit a locked BRIEF.md does not change.
import { read, flat, need, SKILL } from "./doc.mjs";

const t = flat(read(SKILL));
need(SKILL, t, "that /brief on the same name starts the next round", /same name[^.]*next round/i);
need(SKILL, t, "that a round shows the prompt with --prompt", /--prompt/);
need(SKILL, t, "that the first question of a round asks what is not right yet", /first question[^.]*not right yet/i);
need(SKILL, t, "what changed since the last round", /changed since the last round/i);
need(SKILL, t, "that the rounds go on until the person says it is the best", /until the person says[^.]*best/i);
need(SKILL, t, "that a locked BRIEF·md does not change after the plan commit", /plan commit[^.]*BRIEF·md[^.]*(does not|cannot) change|BRIEF·md[^.]*plan commit[^.]*(does not|cannot) change/i);
const n = read(SKILL).trimEnd().split("\n").length;
if (n > 100) { console.log(`${SKILL} has ${n} lines; 100 is the limit`); process.exit(1); }
console.log("The brief skill says how to polish the same brief in rounds until the person says it is the best.");
