// Criterion 3: the Steps part has four numbered steps, in this order:
// 1 say what limits the number, before the measure; 2 record a baseline;
// 3 change one thing; 4 measure again. Each step is read with the lines
// that continue it; other words are allowed. The order is held too: the
// baseline is not recorded in step 1, and no change is made before step 3.
import { FILE, approach, check, fail, items, lacks, plain } from "./lib.mjs";

const STEPS = [
  ["say what limits the number, before the measure", [["what limits the number", /\blimit(s|ed|ing)?\b/], ["before the measure", /\bbefore\b/]]],
  ["record a baseline", [["record", /\brecord(s|ed)?\b/], ["baseline", /\bbaseline\b/]]],
  ["change one thing", [["change", /\bchange\b/], ["one thing", /\b(one|single)\b/]]],
  ["measure again", [["measure", /\bmeasure(s|d)?\b/], ["again", /\bagain\b/]]],
];

check(() => {
  const steps = items(approach("Steps").parts.Steps, /^\s*\d+[.)]\s+/).map(plain);
  if (steps.length !== STEPS.length) fail(`the Steps part of ${FILE} has ${steps.length} numbered steps; the request has ${STEPS.length} (${STEPS.map(([n]) => n).join("; ")})`);
  for (const [i, [name, terms]] of STEPS.entries()) {
    const missing = lacks(steps[i], terms);
    if (missing.length) fail(`step ${i + 1} of ${FILE} is not "${name}": it lacks ${missing.join(", ")} (it says: "${steps[i]}")`);
  }
  if (/\brecord(s|ed)?\b/.test(steps[0])) fail(`the steps of ${FILE} are not in the order of the request: step 1 records something, and the baseline is step 2 (it says: "${steps[0]}")`);
  if (/\bchange (one|a single)\b/.test(steps[0] + " " + steps[1])) fail(`the steps of ${FILE} are not in the order of the request: a change is made before step 3`);
  return `the Steps part of ${FILE} has 4 numbered steps in the order of the request: ${STEPS.map(([n], i) => `${i + 1} ${n}`).join("; ")}`;
});
