// Criterion 3: skills/onus/SKILL.md says where a project's own workflow is
// (it names `.onus/workflows`), and it is 80 lines at most. A text check:
// it reads the skill, it does not see an agent follow it. The size held
// before the work, and it must stay true.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const rel = "skills/onus/SKILL.md";
const path = join(process.env.ONUS_ROOT || process.cwd(), rel);
const fail = (m) => { console.error(`not met: ${m}`); process.exit(1); };
if (!existsSync(path)) { console.error(`fixture error: ${rel} is missing`); process.exit(2); }
const text = readFileSync(path, "utf8");
const count = text.trimEnd().split("\n").length;
if (!/^#+\s+Steps\b/m.test(text)) { console.error(`fixture error: ${rel} has no heading "Steps"`); process.exit(2); }
if (!/\.onus\/workflows/.test(text)) fail(`${rel} does not name \`.onus/workflows\`, the folder of a project's own workflow`);
if (count > 80) fail(`${rel} has ${count} lines; 80 at most`);
console.log(`ok: ${rel} names \`.onus/workflows\`, the folder of a project's own workflow, and has ${count} lines (80 at most)`);
