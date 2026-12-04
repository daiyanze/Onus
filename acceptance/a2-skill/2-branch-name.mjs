// The skill (SKILL.md or workflows/feature.md) gives a pattern for the name of
// the branch, and the pattern holds `<sprint>`: for example `onus/<sprint>`,
// or "the branch is named `<sprint>`". A command (`onus lock <sprint>`) or a
// path under acceptance/ or evidence/ is not a branch name.
import { SKILL, both, fail } from "./lib.mjs";
const text = both();
const NEAR = 160;
let hit = null;
for (const m of text.matchAll(/`([^`\n]*<sprint>[^`\n]*)`|((?:[\w.-]+\/)+<sprint>[\w./-]*)/g)) {
  const token = m[1] ?? m[2];
  if (/\s/.test(token) || /^(acceptance|evidence)\/|\.\w+$/.test(token)) continue;
  const before = text.slice(Math.max(0, m.index - NEAR), m.index);
  const after = text.slice(m.index + m[0].length, m.index + m[0].length + NEAR);
  if (token !== "<sprint>") {
    // A pattern with more than the name alone: the word "branch" must be near it.
    if (/\bbranch/i.test(before.split(/\. (?=[A-Z*\d])/).at(-1)) || /\bbranch/i.test(after.split(/\. (?=[A-Z*\d])/)[0])) hit = token;
  } else if (/\bbranch(es)?\b[^.`]{0,40}$/i.test(before) && /\b(nam|call)\w*[^.`]{0,20}$|\bbranch,? $|\bbranch (is|as|=) $/i.test(before)) hit = token;
  else if (/^,? (is|as) (also )?the (name of the )?branch\b|^ branch\b/i.test(after)) hit = token;
  if (hit) break;
}
if (!hit) fail(`the skill names the sprint and not the branch: no step gives a pattern for the branch name that holds \`<sprint>\` (for example \`onus/<sprint>\`, or "name the branch \`<sprint>\`"), in ${SKILL} or the workflow`);
console.log(`ok: the skill gives the branch name as a pattern that holds <sprint>: ${hit}`);
