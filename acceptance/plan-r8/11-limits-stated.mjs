// Criterion: the plan states the limits of this work: `scripts/onus.mjs`
// stays at 360 lines, new code goes to `scripts/onus-more.mjs`, no new
// dependency, no new skill. Proved on the lines the work adds to the plan.
import { addedLines, fail, ok } from "./lib.mjs";

const t = addedLines().join("\n");
const want = [["360 lines for scripts/onus.mjs", /\b360\b/], ["new code in onus-more.mjs", /onus-more\.mjs/], ["no new dependency", /\bno new dependenc/i], ["no new skill", /\bno new skill/i]];
const miss = want.filter(([, re]) => !re.test(t)).map(([w]) => w);
if (miss.length) fail(`the lines added to the plan do not state: ${miss.join("; ")}`);
ok("the plan states the limits: onus.mjs at 360 lines, new code in onus-more.mjs, no new dependency, no new skill");
