// level: structure
// The files of the old method are not in bench/: bench/legacy/, bench/review/,
// the notes app (bench/fixture/, bench/fixture-rules/, bench/patches/), the
// graders and prompts of cp1 and cp2, the themes t0 and t1 with
// bench/themes/rules/, the open grader of t0 and the tests of bench/review/.
// What the request keeps is still there.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { REMOVED_PATHS, ROOT, check, fail, sh, stillThere } from "./lib.mjs";

const KEPT = [
  "bench/run.mjs", "bench/report.mjs", "bench/verdict.mjs", "bench/scrub.mjs", "bench/lib/token-audit.mjs", "bench/lib/verdict.mjs",
  "bench/criteria/decisive-v2.json", "bench/themes/t1-hard/REQUIREMENTS.md", "bench/themes/t1-hard/acceptance", "bench/themes/t1-hard/seed",
  "bench/graders/theme.mjs", "bench/graders/suite.mjs", "bench/prompts/theme.md", "bench/prompts/task.md", "bench/prompts/python.md",
  "bench/RESULTS.md", "bench/results", "bench/README.md",
];

check(() => {
  const there = stillThere();
  if (there.length) fail(`${there.length} of ${REMOVED_PATHS.length} paths of the old method are still there: ${there.join(", ")}`);
  const ls = sh("git", ["ls-files", "--", ...REMOVED_PATHS]);
  const tracked = ls.status === 0 ? ls.stdout.split("\n").filter(Boolean) : [];
  if (tracked.length) fail(`git still holds ${tracked.length} files under the removed paths (deleted in the work tree only): ${tracked.slice(0, 4).join(", ")}`);
  const lost = KEPT.filter((p) => !existsSync(join(ROOT, p)));
  if (lost.length) fail(`the cut took what the request keeps: ${lost.join(", ")}`);
  return `none of the ${REMOVED_PATHS.length} paths of the old method is in bench/ or in git (${REMOVED_PATHS.slice(0, 5).join(", ")}, ...), and the ${KEPT.length} kept paths are there`;
});
