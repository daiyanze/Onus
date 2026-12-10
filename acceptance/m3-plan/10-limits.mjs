// level: structure
// Criterion: the limits stay as revision 12, part E says: revision 13 says so,
// and the files hold them: `scripts/onus.mjs` at 360 lines, `SKILL.md` at 80,
// a workflow file of the skill at 40, `writer.md` at 40.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, fail, find, ok, part, sections } from "./lib.mjs";

const p = part();
const r = find(sections(p).concat(p.split(/\n\s*\n/)), [
  ["limits", /\blimits?\b/i],
  ["revision 12", /\brevision 12\b|\brev(\.|ision)? ?12\b/i],
]);
if (r.missing.length) fail(`revision 13 does not say that the limits stay as revision 12 says; it lacks: ${r.missing.join("; ")}`);
const count = (f) => readFileSync(join(ROOT, f), "utf8").replace(/\n$/, "").split("\n").length;
const caps = [["scripts/onus.mjs", 360], ["skills/onus/SKILL.md", 80], ["skills/onus/writer.md", 40]];
const wf = join(ROOT, "skills/onus/workflows");
if (existsSync(wf)) for (const f of readdirSync(wf)) if (f.endsWith(".md")) caps.push([`skills/onus/workflows/${f}`, 40]);
const over = caps.filter(([f, n]) => !existsSync(join(ROOT, f)) || count(f) > n).map(([f, n]) => `${f} (${existsSync(join(ROOT, f)) ? count(f) : "missing"} > ${n})`);
if (over.length) fail(`a limit of revision 12, part E does not hold: ${over.join(", ")}`);
ok("Revision 13 keeps the limits of revision 12, and onus.mjs, SKILL.md, writer.md and each workflow file are within them.");
