// Criterion 4, the rule of the proof: the Proof part says that the author
// records `acceptance/<sprint>/baseline.json` at the plan commit; that one
// check runs the same measure at the head and compares its median with the
// recorded baseline; that it fails unless the median beats the baseline by
// the margin and by more than the spread; and that it fails at the plan
// commit. Each of the three rules is wanted in one list item or one
// paragraph. Words are compared with no markdown marks and no case.
import { FILE, approach, check, oneBlock } from "./lib.mjs";

const RECORD = [
  ["the author", /\bauthor\b/],
  ["records", /\brecord(s|ed)?\b/],
  ["acceptance/<sprint>/baseline.json", /acceptance\/<sprint>\/baseline\.json/],
  ["at the plan commit", /\bplan commit\b/],
];
const COMPARE = [
  ["one check", /\b(one|a|the) check\b/],
  ["runs the same measure", /\bsame (measure|command)\b/],
  ["at the head", /\bhead\b/],
  ["its median", /\bmedian\b/],
  ["the recorded baseline", /\bbaseline\b/],
  ["it fails unless", /\bfails?\b/],
  ["by the margin", /\bmargin\b/],
  ["and by more than the spread", /\bmore than\b[^.]*\bspread\b|\bspread\b[^.]*\b(more|greater|larger|above|over|exceed)/],
];
const AT_PLAN = [
  ["it fails", /\bfails?\b/],
  ["at the plan commit", /\bplan commit\b/],
];

check(() => {
  const body = approach("Proof").parts.Proof;
  oneBlock(body, RECORD, "that the author records acceptance/<sprint>/baseline.json at the plan commit");
  oneBlock(body, COMPARE, "that one check runs the same measure at the head and fails unless its median beats the baseline by the margin and by more than the spread");
  oneBlock(body, AT_PLAN, "that the check fails at the plan commit");
  return `the Proof part of ${FILE} says: the author records acceptance/<sprint>/baseline.json at the plan commit; one check runs the same measure at the head and fails unless its median beats the baseline by the margin and by more than the spread; it fails at the plan commit`;
});
