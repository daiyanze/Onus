// level: structure
// Criterion: the steps of skills/onus/SKILL.md tell the lead not to poll with
// `sleep` while the writer runs, and no sentence of SKILL.md tells it to poll
// or to sleep. SKILL.md stays at 80 lines at most (folded in).
import { NEG, SKILL, fail, items, leadSteps, ok, sentences, skill } from "./lib.mjs";

const { text, n } = skill();
const steps = sentences(leadSteps(text));
const rule = steps.find((s) => /\bsleep\b/i.test(s) && NEG.test(s));
if (!rule) fail(`no sentence of the steps of ${SKILL} tells the lead not to poll with sleep`);
const bad = sentences(items(text)).find((s) => /\bsleep(s|ing)?\b|\bpoll(s|ing)?\b/i.test(s) && !NEG.test(s));
if (bad) fail(`a sentence of ${SKILL} tells the lead to poll or sleep: "${bad.slice(0, 100)}"`);
ok(`the steps of ${SKILL} (${n} lines, 80 at most) say not to poll with sleep, and no sentence says to: "${rule.slice(0, 90)}"`);
