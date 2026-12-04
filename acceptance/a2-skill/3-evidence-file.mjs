// The skill (SKILL.md or workflows/feature.md) names the one file to commit as
// evidence, `evidence/<sprint>.md`, and no step still says to commit the whole
// folder `evidence/` (that took the run log with it).
import { SKILL, FEATURE, fail, flat, read } from "./lib.mjs";
const texts = { [SKILL]: flat(read(SKILL)), [FEATURE]: flat(read(FEATURE)) };
if (!Object.values(texts).some((t) => t.includes("evidence/<sprint>.md"))) fail(`the skill does not name the file to commit as evidence: \`evidence/<sprint>.md\` is in neither ${SKILL} nor ${FEATURE}`);
for (const [rel, t] of Object.entries(texts)) {
  for (const m of t.matchAll(/\bcommit\b[^.`]{0,40}`evidence\/?`/gi)) {
    if (/\b(not|never|n't)\s*$/i.test(t.slice(Math.max(0, m.index - 12), m.index))) continue;
    fail(`${rel} still says to commit the whole folder: "${m[0]}". Name the file \`evidence/<sprint>.md\` there`);
  }
}
console.log("ok: the skill names evidence/<sprint>.md as the file to commit, and no step says to commit the whole folder evidence/");
