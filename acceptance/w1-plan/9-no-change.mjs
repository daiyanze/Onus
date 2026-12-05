// Criterion (point 8): the plan says nothing changes in
// `workflows/sprint.md`, `scripts/onus.mjs` (360 lines) and `hooks/`, and
// `SKILL.md` stays at 80 lines at most. Folded in, as limits that hold before
// the work: these files are as the plan says at the head (hooks/ as in
// origin/sprint/W1, scripts/onus.mjs 360 lines at most, SKILL.md 80 at most).
import { base, blocks, changedFrom, fail, find, leadWriter, ok, read } from "./lib.mjs";

const b = base();
const hooks = changedFrom(b, "hooks");
if (hooks.length) fail(`hooks/ must not change; differs from ${b}: ${hooks.join(", ")}`);
const lines = (rel) => read(rel).trimEnd().split("\n").length;
if (lines("scripts/onus.mjs") > 360) fail(`scripts/onus.mjs has ${lines("scripts/onus.mjs")} lines; 360 at most`);
if (lines("skills/onus/SKILL.md") > 80) fail(`skills/onus/SKILL.md has ${lines("skills/onus/SKILL.md")} lines; 80 at most`);

const units = blocks(leadWriter());
const same = find(units, [
  ["no change", /\b(no change|not change|unchanged|do(es)? not change|stays?)\b/i],
  ["`workflows/sprint.md`", /workflows\/sprint\.md|`sprint\.md`/],
  ["`scripts/onus.mjs`", /scripts\/onus\.mjs/],
  ["360 lines", /\b360\b/],
  ["`hooks/`", /hooks\//],
]);
if (same.missing.length) fail(`no paragraph says which files do not change; it lacks: ${same.missing.join("; ")}`);
const skill = find(units, [["`SKILL.md`", /SKILL\.md/], ["80 lines at most", /\b80\b/]]);
if (skill.missing.length) fail(`no paragraph keeps SKILL.md at 80 lines at most; it lacks: ${skill.missing.join("; ")}`);
ok(`revision 9 says workflows/sprint.md, scripts/onus.mjs (360 lines) and hooks/ do not change and SKILL.md stays at 80 lines; hooks/ as in ${b}`);
