// Criterion 4, the words of the Proof part: `findings/<sprint>.md` names the
// criterion, the result of each version, and the version that is kept. One
// check reads the finding and the history: there are 2 or 3 versions; each
// has a commit after the plan commit that adds its folder; at the head the
// folder of the kept version is there and the folders of the others are
// deleted. It fails at the plan commit, because the finding is not there.
// The PR names the criterion and the result of each version. The last two
// are each wanted in one list item or one paragraph. Words are compared
// with no markdown marks and no case.
import { FILE, approach, check, fail, lacks, plain } from "./lib.mjs";

const GONE = /\b(deleted?|removed?|gone|not there|absent|missing|no longer)\b/;
const TERMS = [
  ["the finding is findings/<sprint>.md", /findings\/<sprint>\.md/],
  ["it names the criterion", /\bcriterion\b/],
  ["the result of each version", /\bresults?\b[\s\S]*\bversions?\b|\bversions?\b[\s\S]*\bresults?\b/],
  ["the version that is kept", /\bkept\b|\bkeeps?\b/],
  ["one check reads the finding", /\bcheck\b[\s\S]*\bfinding\b|\bfinding\b[\s\S]*\bcheck\b/],
  ["and the history", /\bhistory\b|\bgit log\b/],
  ["2 or 3 versions", /\b(2|two)\b[^.]{0,12}\b(3|three)\b/],
  ["a commit after the plan commit", /\bcommit\b[^.]*\bafter\b[^.]*\bplan commit\b|\bafter\b[^.]*\bplan commit\b[^.]*\bcommit\b|\bplan commit\b[^.]*\b(later|then)\b[^.]*\bcommit\b/],
  ["that adds its folder", /\badd(s|ed)?\b[^.]*\bfolders?\b|\bfolders?\b[^.]*\badd(s|ed)\b/],
  ["at the head", /\bhead\b/],
  ["the folders of the others are deleted", new RegExp(`\\bothers?\\b[^.]*${GONE.source}|${GONE.source}[^.]*\\bothers?\\b`)],
];
const AT_PLAN = [
  ["it fails", /\bfails?\b/],
  ["at the plan commit", /\bplan commit\b/],
  ["because the finding is not there", /\bfinding\b[^.]*\b(not there|missing|absent|not written|does not exist)\b|\bno finding\b|\bwithout (a|the) finding\b/],
];
const IN_PR = [
  ["the PR", /\bpr\b|\bpull request\b/],
  ["names the criterion", /\bcriterion\b/],
  ["and the result of each version", /\bresults?\b/],
];

check(() => {
  const body = approach("Proof").parts.Proof;
  const missing = lacks(plain(body), TERMS);
  if (missing.length) fail(`the Proof part of ${FILE} does not say: ${missing.join("; ")}`);
  // Blocks: a list item with its continuation lines, or a paragraph.
  const blocks = body.split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+[.)])\s)/).map(plain).filter(Boolean);
  for (const [what, terms] of [["that the check fails at the plan commit, because the finding is not there", AT_PLAN], ["that the PR names the criterion and the result of each version", IN_PR]]) {
    const best = blocks.map((b) => lacks(b, terms)).sort((a, b) => a.length - b.length)[0] ?? terms.map(([n]) => n);
    if (best.length) fail(`no list item or paragraph of the Proof part of ${FILE} says ${what}; the nearest lacks: ${best.join("; ")}`);
  }
  return `the Proof part of ${FILE} names findings/<sprint>.md with the criterion, each result and the kept version; one check on the finding and the history (2 or 3 versions, a commit after the plan commit that adds each folder, at the head only the kept folder); its fail at the plan commit; and the PR line`;
});
