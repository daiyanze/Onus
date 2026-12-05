// Criterion 3: the Steps part has four numbered steps, in this order:
// 1 state the question; 2 trace the code; 3 run what answers the question;
// 4 write the finding with its evidence in `findings/<sprint>.md`. Each
// step is read with the lines that continue it; other words are allowed.
import { FILE, approach, check, fail, items, lacks, plain } from "./lib.mjs";

const STEPS = [
  ["state the question", [["question", /\bquestion\b/]]],
  ["trace the code", [["trace", /\btrac(e|es|ing)\b/], ["code", /\bcode\b/]]],
  ["run what answers the question", [["run", /\bruns?\b/], ["answer", /\banswers?\b/]]],
  ["write the finding with its evidence in findings/<sprint>.md", [["finding", /\bfinding\b/], ["evidence", /\bevidence\b/], ["findings/<sprint>.md", /findings\/<sprint>\.md/]]],
];

check(() => {
  const steps = items(approach("Steps").parts.Steps, /^\s*\d+[.)]\s+/).map(plain);
  if (steps.length !== STEPS.length) fail(`the Steps part of ${FILE} has ${steps.length} numbered steps; the request has ${STEPS.length} (${STEPS.map(([n]) => n).join("; ")})`);
  for (const [i, [name, terms]] of STEPS.entries()) {
    const missing = lacks(steps[i], terms);
    if (missing.length) fail(`step ${i + 1} of ${FILE} is not "${name}": it lacks ${missing.join(", ")} (it says: "${steps[i]}")`);
  }
  if (/\btrac(e|es|ing)\b/.test(steps[0]) || /\bfindings\/<sprint>\.md/.test(steps[0] + steps[1] + steps[2])) fail(`the steps of ${FILE} are not in the order of the request: the trace is in step 1, or the finding file is written before step 4`);
  return `the Steps part of ${FILE} has 4 numbered steps in the order of the request: ${STEPS.map(([n], i) => `${i + 1} ${n}`).join("; ")}`;
});
