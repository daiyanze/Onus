// Criterion (point 4): one writer at a time. Read in skills/onus/SKILL.md, in
// the steps the lead follows.
import { SKILL, fail, items, leadSteps, ok, sentences, writerSteps } from "./lib.mjs";

writerSteps();
const said = sentences(items(leadSteps().text));
const one = said.find((x) => /\b(one|1|single|only one)\s+writer\b[^.]*\b(at a time|at once|only)\b|\bone writer\b|\bno (second|other|two) writers?\b|\bnever (start )?two writers\b|\bnot (start )?(a )?second writer\b/i.test(x));
if (!one) fail(`the steps of ${SKILL} do not say that one writer works at a time`);
ok(`the steps of ${SKILL} say one writer at a time: "${one.slice(0, 100)}"`);
