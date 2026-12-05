// Criterion 4: step 4 of the skill says that the plan commit holds
// `acceptance/<sprint>/` and that workflow file. The words of step 4 are
// read (no markdown marks; other words are allowed), and the rule is
// walked on the real surface: in a temporary project, a plan commit that
// holds acceptance/s/ and .onus/workflows/triage-desk.md, with a lock that
// names the workflow, gives `onus verify`: pass (exit 0) after the work.
// Before this sprint that plan commit is tamper ("the plan commit holds
// work").
import { NAME, SKILL, all, check, fail, flowPath, honest, lacks, step, today } from "./lib.mjs";

const TERMS = [
  ["acceptance/<sprint>/", /acceptance\/<sprint>\//],
  ["the workflow file", /\bworkflow\b|\.onus\/workflows\//i],
  ["the plan commit", /\bplan commit\b/i],
];

check(() => {
  today();
  const text = step(4);
  const missing = lacks(text, TERMS);
  if (missing.length) fail(`step 4 of ${SKILL} does not say that the plan commit holds acceptance/<sprint>/ and the workflow file; it lacks: ${missing.join("; ")}`);
  const p = honest();
  const held = p.git("show", "--name-only", "--format=", "HEAD~1").split("\n").sort();
  const v = p.run("verify", "s");
  if (v.code !== 0 || !/^verify: pass\b/m.test(v.text)) fail(`a plan commit that holds acceptance/s/ and ${flowPath()}, with a lock that names ${NAME}: wanted verify: pass (exit 0), got exit ${v.code} and "${all(v)}"`);
  return `step 4 of ${SKILL} names acceptance/<sprint>/ and the workflow file for the plan commit, and a plan commit that holds ${held.join(", ")} gives verify: pass (exit 0)`;
});
