// Criterion 2: the When part of the approach says the request is a
// question, the result is a finding, and no code changes. The words are
// compared with no markdown marks and no case; other words are allowed.
import { FILE, approach, check, fail, lacks, plain } from "./lib.mjs";

const TERMS = [
  ["a question", /\bquestions?\b/],
  ["the result is a finding", /\bfindings?\b/],
  ["no code change", /\b(no|not|nothing|without|never)\b[^.]*\b(code|source)\b|\b(code|source)\b[^.]*\b(no|not|never|unchanged|untouched)\b/],
];

check(() => {
  const when = plain(approach("When").parts.When);
  const missing = lacks(when, TERMS);
  if (missing.length) fail(`the When part of ${FILE} does not say: ${missing.join("; ")} (it says: "${when}")`);
  return `the When part of ${FILE} names a question, a finding as the result, and no code change: "${when}"`;
});
