// level: structure
// Finding: a line of a request's decided.md is not in the form of revision 13 ("The fields are cut at ` | `. A field
// holds no ` | `."), so `onus brief` shows "decided.md line <k> is not in the form" and counts it as a thing to look
// at, on the page of the request and of the sprint. evidence/m3-plan/decided.md line 4 holds " | " inside a field.
// This check reads each evidence/<sprint>/decided.md of the requests of this sprint (acceptance/m3-*/LOCK.json).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
const sprints = readdirSync(join(ROOT, "acceptance")).filter((d) => /^m3-/.test(d) && existsSync(join(ROOT, "acceptance", d, "LOCK.json")));
if (!sprints.length) { console.error("fixture error: no acceptance/m3-*/LOCK.json"); process.exit(2); }
const bad = [];
let count = 0;
for (const s of sprints) {
  const file = join(ROOT, "evidence", s, "decided.md");
  if (!existsSync(file)) continue;
  readFileSync(file, "utf8").split("\n").forEach((row, k) => {
    if (!row.startsWith("- ")) return;
    count++;
    const f = row.slice(2).split(" | ").map((x) => x.trim());
    if (f.length !== 3 || f.some((x) => !x)) bad.push(`evidence/${s}/decided.md line ${k + 1} has ${f.length} fields`);
  });
}
if (bad.length) { console.error(`not met: ${bad.join("; ")}: onus brief shows each as "not in the form" in "Look at these"`); process.exit(1); }
console.log(`Each of the ${count} choices in the decided.md files of sprint M3 has three fields, so no page shows one as "not in the form".`);
