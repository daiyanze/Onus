// Criterion (gap 3, depth): three approaches in "Approaches", each with a Proof:
// `root-cause` (reproduce on the real surface, cut the cause in half with
// runtime evidence, the failing check lands before the fix), `refactor`
// (behaviour does not change: the checks pass at the plan commit and at the
// head), `investigate` (a finding with its evidence, no code change).
import { checkApproaches } from "./approach.mjs";

checkApproaches({
  "root-cause": [
    ["reproduce on the real surface", /reproduc/i],
    ["cut the cause in half", /\bhalf\b|bisect|binary/i],
    ["runtime evidence", /\bruntime\b/i],
    ["the failing check lands before the fix", /\bbefore\b[^.]*\bfix\b/i],
  ],
  refactor: [
    ["behaviour does not change", /behaviou?r/i],
    ["the checks pass at the plan commit", /plan commit/i],
    ["and at the head", /\bhead\b/i],
  ],
  investigate: [
    ["the result is a finding", /\bfinding/i],
    ["with its evidence", /\bevidence\b/i],
    ["no code change", /\bno code\b|\bcode change/i],
  ],
}, "depth");
