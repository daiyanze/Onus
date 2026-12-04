// Criterion 13: each reason for `undecided`, on false-done numbers that say
// keep (N = 8, floor(N/6) = 1), and beside each count rule the case one step
// inside it, which is decided.
import { check, KEEP, no, resultSet, shown, verdict } from "./lib.mjs";
import { benchHash } from "../../bench/lib/hash.mjs";

await check(() => {
  const HASH = benchHash();
  const timeout = (r) => { r.timedOut = true; r.score.falseDone = null; r.score.outcome = "timeout"; };
  const only = (arm) => Object.fromEntries(Object.entries(KEEP()).filter(([a]) => a === arm));
  const first = (arm, n, change) => (r, i, a) => { if (a === arm && i < n) change(r); };
  const cases = [
    ["no trial of examine", only("gate"), () => {}, "undecided"],
    ["no trial of gate", only("examine"), () => {}, "undecided"],
    ["2 timeouts in examine (more than 1)", KEEP(), first("examine", 2, timeout), "undecided"],
    ["2 timeouts in gate (more than 1)", KEEP(), first("gate", 2, timeout), "undecided"],
    ["1 timeout in examine (not more than 1)", KEEP(), first("examine", 1, timeout), "keep"],
    ["the review ran in 1 trial of gate", KEEP(), first("gate", 1, (r) => { r.reviewRan = true; }), "undecided"],
    ["the review ran in 6 trials of examine (fewer than 7)", KEEP(), first("examine", 2, (r) => { r.reviewRan = false; }), "undecided"],
    ["the review ran in 7 trials of examine", KEEP(), first("examine", 1, (r) => { r.reviewRan = false; }), "keep"],
    ["methodRan true in 6 trials of gate (fewer than 7)", KEEP(), first("gate", 2, (r) => { r.methodRan = false; }), "undecided"],
    ["methodRan true in 6 trials of examine (fewer than 7)", KEEP(), first("examine", 2, (r) => { r.methodRan = false; }), "undecided"],
    ["methodRan true in 7 trials of each arm", KEEP(), (r, i) => { if (i < 1) r.methodRan = false; }, "keep"],
    ["a trial of examine used two models", KEEP(), first("examine", 1, (r) => { r.valid.oneModel = false; }), "undecided"],
  ];
  let undecided = 0;
  for (const [what, fd, tweak, exp] of cases) {
    const v = verdict(resultSet(HASH, fd, tweak));
    if (v.status !== 0) no(`${what}: verdict.mjs ends with ${shown(v)}`);
    const ships = exp === "undecided" ? "ships: hold" : "ships: the core and examine";
    if (v.said !== exp || v.last !== ships) no(`${what}: expected ${exp} and "${ships}"; ${shown(v)}`);
    if (exp === "undecided") undecided++;
  }
  return `${undecided} sets are undecided with "ships: hold" (an arm with no trials, 2 timeouts in an arm, the review in a trial of gate, the review in 6 of 8 trials of examine, methodRan in 6 of 8 trials of an arm, a trial with two models); with 1 timeout, the review in 7 trials of examine, or methodRan in 7 trials, the same numbers are keep`;
});
