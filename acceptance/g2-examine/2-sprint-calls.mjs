// level: structure
// A file: in the part "## Steps" of skills/onus/workflows/sprint.md, exactly one step names the workflow
// `examine`; that step names the diff of the whole sprint branch (the sprint branch, `sprint/<name>`, the whole
// sprint, or `--base`); and it comes before the step that opens the sprint's PR ("Open one PR"), or before those
// words in the same step. (A workflow is
// text that the lead follows; no command can run it.)
import { check, fail, part, steps, workflow } from "./lib.mjs";

check(() => {
  const all = steps(part(workflow("sprint"), "Steps"));
  if (!all.length) fail("sprint.md has no numbered steps in its part ## Steps");
  const named = all.map((s, i) => [s, i]).filter(([s]) => /\bexamine\b/i.test(s));
  if (named.length !== 1) fail(`${named.length} steps of sprint.md name the workflow examine; wanted exactly 1 (it is called one time)`);
  const [[step, at]] = named;
  if (!/sprint\/<name>|sprint branch|whole sprint|--base/i.test(step)) fail(`the step of sprint.md that names examine does not name the diff of the whole sprint branch: ${step}`);
  const pr = all.findIndex((s) => /open one PR/i.test(s));
  if (pr < 0) fail("sprint.md has no step that opens the sprint's PR (Open one PR)");
  const before = at < pr || (at === pr && step.search(/\bexamine\b/i) < step.search(/open one PR/i));
  if (!before) fail(`the step that names examine (step ${at + 1}) is not before the step that opens the sprint's PR (step ${pr + 1})`);
  return `sprint.md calls examine in one step (step ${at + 1}), on the diff of the whole sprint branch, before the step that opens the sprint's PR (step ${pr + 1})`;
});
