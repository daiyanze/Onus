// Criterion 4: the Proof part says that the finding is
// `findings/<sprint>.md`; that each claim in it has a command and a line
// that the command prints; that one check runs each command again and finds
// the line; that the same check fails when the diff from the plan commit
// touches a path outside `findings/` and `evidence/`; and why one check
// holds both: the diff rule alone passes at the plan commit, and a check
// must fail there. The reason is wanted in one list item or one paragraph.
// Words are compared with no markdown marks and no case.
import { FILE, approach, check, fail, lacks, plain } from "./lib.mjs";

const TERMS = [
  ["the finding is findings/<sprint>.md", /findings\/<sprint>\.md/],
  ["each claim has a command", /\bclaims?\b[\s\S]*\bcommand\b/],
  ["a line that the command prints", /\bprints?\b|\bprinted\b/],
  ["a check runs each command again", /\b(again|a second time|re-?runs?)\b/],
  ["and finds the line", /\bfinds?\b[\s\S]*\bline\b|\bline\b[\s\S]*\b(found|there|missing|absent)\b/],
  ["the diff from the plan commit", /\bdiff\b[\s\S]*\bplan commit\b|\bplan commit\b[\s\S]*\bdiff\b/],
  ["a path outside findings/", /findings\/(?!<)/],
  ["and evidence/", /\bevidence\//],
];
const REASON = [
  ["one check holds both", /\b(one|same|single|both)\b/],
  ["the diff rule passes at the plan commit", /\bplan commit\b/],
  ["passes", /\bpass(es)?\b/],
  ["a check must fail there", /\bfails?\b/],
  ["the diff rule", /\bdiff\b/],
];

check(() => {
  const body = approach("Proof").parts.Proof;
  const proof = plain(body);
  const missing = lacks(proof, TERMS);
  if (missing.length) fail(`the Proof part of ${FILE} does not say: ${missing.join("; ")}`);
  // Blocks: a list item with its continuation lines, or a paragraph.
  const blocks = body.split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+[.)])\s)/).map(plain).filter(Boolean);
  const best = blocks.map((b) => lacks(b, REASON)).sort((a, b) => a.length - b.length)[0] ?? REASON.map(([n]) => n);
  if (best.length) fail(`no list item or paragraph of the Proof part of ${FILE} says why one check holds both rules (the diff rule alone passes at the plan commit, and a check must fail there); the nearest lacks: ${best.join("; ")}`);
  return `the Proof part of ${FILE} names findings/<sprint>.md, a command and a printed line for each claim, one check that runs each command again and fails on a diff outside findings/ and evidence/, and the reason: the diff rule alone passes at the plan commit`;
});
