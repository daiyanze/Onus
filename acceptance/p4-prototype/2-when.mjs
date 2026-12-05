// Criterion 2: the When part of the approach says the task is one open
// design choice that a small run can settle. The words are compared with no
// markdown marks and no case; other words are allowed.
import { FILE, approach, check, fail, lacks, plain } from "./lib.mjs";

const TERMS = [
  ["one choice", /\b(one|a|single)\b[^.]*\b(choice|decision)\b/],
  ["the choice is open", /\b(open|not settled|unsettled|undecided|not decided)\b/],
  ["a design choice", /\bdesign\b/],
  ["a small run", /\b(small|short|little|quick)\b/],
  ["the run can settle it", /\b(settle|settles|settled|decide|decides|answer|answers)\b/],
];

check(() => {
  const when = plain(approach("When").parts.When);
  const missing = lacks(when, TERMS);
  if (missing.length) fail(`the When part of ${FILE} does not say: ${missing.join("; ")} (it says: "${when}")`);
  return `the When part of ${FILE} names one open design choice that a small run can settle: "${when}"`;
});
