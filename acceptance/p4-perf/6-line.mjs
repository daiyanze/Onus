// Criterion 4, the evidence line: one list item or paragraph of the Proof
// part says that the line the check prints has the command, the machine,
// the count of runs and both numbers (the median of the baseline and the
// median at the head). Words are compared with no markdown marks and no case.
import { FILE, approach, check, oneBlock } from "./lib.mjs";

const LINE = [
  ["the line that the check prints", /\bprints?\b|\bprinted\b/],
  ["the command", /\bcommand\b/],
  ["the machine", /\bmachine\b/],
  ["the count of runs", /\bruns\b/],
  ["both numbers", /\bboth (numbers|medians)\b|\btwo (numbers|medians)\b|\bmedians\b|\bbaseline\b[^.]*\bhead\b|\bhead\b[^.]*\bbaseline\b/],
];

check(() => {
  oneBlock(approach("Proof").parts.Proof, LINE, "that the line the check prints has the command, the machine, the count of runs and both numbers");
  return `the Proof part of ${FILE} says that the line the check prints has the command, the machine, the count of runs and both numbers`;
});
