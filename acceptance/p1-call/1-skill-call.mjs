// Criterion 1: step 2 of skills/onus/SKILL.md also reads the index
// (skills/onus/approaches/INDEX.md). A line fits: the author gets the
// approach's Proof with the brief (step 2 or step 3 says so), the writer
// copies the approach's Steps into the task list. No line fits: no
// approach. Step 4 locks with the approach (`--approach`), so the lock can
// name it. The skill text is what the agent reads, so this is a check of
// that text; the words are compared loosely (case, marks).
import { check, fail, steps } from "./lib.mjs";

const flat = (s) => s.replace(/[`*_]/g, "").toLowerCase();

check(() => {
  const s = steps();
  for (const n of [2, 3, 4]) if (!s[n]) fail(`skills/onus/SKILL.md has no step ${n}`);
  const two = flat(s[2]);
  const at = two.indexOf("approaches/index.md");
  if (at < 0) fail(`step 2 of skills/onus/SKILL.md does not read approaches/INDEX.md: "${s[2]}"`);
  const after = two.slice(Math.min(at, two.indexOf("approach")));
  if (!/\bproof\b/.test(`${after} ${flat(s[3])}`)) fail("neither step 2 (after the index) nor step 3 gives the author the approach's Proof");
  if (!/\bproof\b/.test(flat(s[3])) && !/\bauthor\b/.test(after)) fail("the Proof of the approach does not go to the author (step 2 names no author after the index, step 3 has no Proof)");
  if (!/\bsteps\b/.test(after) || !/task list/.test(after)) fail(`step 2, after the index, does not have the writer copy the approach's Steps into the task list: "${s[2]}"`);
  if (!/no approach/.test(after)) fail(`step 2 does not say that when no line fits there is no approach: "${s[2]}"`);
  if (!/--approach\b/.test(s[4])) fail(`step 4 does not lock with the approach (\`--approach\`): "${s[4]}"`);
  return "skills/onus/SKILL.md step 2 reads approaches/INDEX.md, gives the author the approach's Proof, copies its Steps into the task list, says no line fits: no approach; step 4 locks with --approach";
});
