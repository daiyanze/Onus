// The skill (SKILL.md or workflows/feature.md) makes the status `onus / verify`
// the condition of the merge: the status name stands near the word "merge".
// A text check: it cannot see a merge on the hosted service (COVERAGE.md).
import { SKILL, both, fail } from "./lib.mjs";
const text = both();
const NEAR = 300;
const names = [...text.matchAll(/onus\s*\/\s*verify/g)];
if (!names.length) fail(`the skill does not name the status \`onus / verify\`: the merge step of ${SKILL} asks only for "CI"`);
const near = names.some((m) => /\bmerg(e|es|ed|ing)\b/i.test(text.slice(Math.max(0, m.index - NEAR), m.index + m[0].length + NEAR)));
if (!near) fail("the skill names `onus / verify`, but not as the condition of the merge: the word \"merge\" is not near it");
console.log("ok: the skill names the status `onus / verify` as the condition of the merge");
