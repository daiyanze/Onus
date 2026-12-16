// onus verify adds one info line with the fired and unanswered risk items; its result does not change.
import { fail, sprintWithWork } from "./risks.mjs";
import { withRepo } from "./repo.mjs";

withRepo("main", (r) => {
  sprintWithWork(r, "s1");
  const v = r.onus(["verify", "s1"]);
  if (v.code !== 0) fail(`verify with unanswered risks: exit ${v.code}, expected 0 (observe)\n${v.out}`);
  if (!/^- risks: 2 fired, 2 without an answer/m.test(v.out)) fail(`verify does not print "- risks: 2 fired, 2 without an answer":\n${v.out}`);
});

console.log("onus verify prints the fired and unanswered risk items and keeps its result.");
