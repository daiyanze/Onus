// Criterion 2: the When part of the approach says that a number must get
// better. The words are compared with no markdown marks and no case; other
// words are allowed.
import { FILE, approach, check, fail, lacks, plain } from "./lib.mjs";

const TERMS = [
  ["a number", /\bnumbers?\b/],
  ["must get better", /\bbetter\b/],
];

check(() => {
  const when = plain(approach("When").parts.When);
  const missing = lacks(when, TERMS);
  if (missing.length) fail(`the When part of ${FILE} does not say: ${missing.join("; ")} (it says: "${when}")`);
  return `the When part of ${FILE} says that a number must get better: "${when}"`;
});
