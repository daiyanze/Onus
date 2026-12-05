// Criterion 5: one list item or paragraph of the Proof part says what the
// check does on a machine that is not the machine of the baseline: it names
// the other machine, and it names a result of the check (it fails, it
// passes, it is blocked or not verified, it stops, it records the baseline
// again, or it does not judge or compare). Words are compared with no
// markdown marks and no case.
import { FILE, approach, check, oneBlock } from "./lib.mjs";

const OTHER = [
  ["a machine", /\bmachines?\b/],
  ["that is not the machine of the baseline", /\b(other|another|different|differs?|not the (same )?machine|is not|does not match|no match|mismatch|unlike)\b/],
  ["what the check does there", /\b(fails?|pass(es)?|blocked|not verified|stops?|exits?|records?|measures?|refuses?|skips?|does not (judge|compare)|judges? (no|nothing)|compares? (no|nothing))\b/],
  ["the check", /\bcheck\b/],
];

check(() => {
  oneBlock(approach("Proof").parts.Proof, OTHER, "what the check does on a machine that is not the machine of the baseline");
  return `the Proof part of ${FILE} says what the check does on a machine that is not the machine of the baseline`;
});
