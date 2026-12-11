// level: surface
// Criterion (4): the task D2 has map.json [R1, R2, R3, H1, H2] and a grader
// that gives results for R1 to R3 and H1 but none for H2. The trial records
// a grader error that names H2 (as for a ticket requirement with no result),
// and the run counts it as a failure: exit not 0.
import { check, no, suite, trials, why } from "./lib.mjs";

await check(() => {
  const s = suite();
  const t = trials(s, "none", "D2");
  const j = t.of("none", "D2");
  if (!j) no(`no result file for D2 (exit ${t.r.status}): ${why(t.r)}`);
  const err = j.score?.graderError;
  if (!err) no(`a grader with no result for the hidden H2 gives no grader error: score ${JSON.stringify(j.score).slice(0, 200)}`);
  if (!/\bH2\b/.test(err)) no(`the grader error does not name H2: ${err}`);
  if (t.r.status === 0) no("the grader error is recorded but the run ends with exit 0");
  return `a grader with no result for the hidden requirement H2 is a grader error ("${err.slice(0, 100)}"), and the run exits ${t.r.status}`;
});
