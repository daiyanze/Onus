// level: surface
// The files: skills/onus/ holds only SKILL.md; skills/lead/ holds SKILL.md (name: lead), writer.md, the 5 workflow
// files and the 7 approach files. `onus workflow` accepts each moved workflow and approach, and `npm run check` passes.
import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, ONUS, fail, sh, read } from "./lib.mjs";
const here = readdirSync(join(ROOT, "skills/onus")).sort();
if (here.join() !== "SKILL.md") fail(`skills/onus/ holds ${here.join(", ")}; wanted SKILL.md alone`);
const want = ["SKILL.md", "writer.md", ...["TEMPLATE", "bugfix", "examine", "feature", "sprint"].map((n) => `workflows/${n}.md`), ...["INDEX", "investigate", "perf", "prototype", "refactor", "root-cause", "text-to-checks"].map((n) => `approaches/${n}.md`)];
for (const f of want) if (!existsSync(join(ROOT, "skills/lead", f))) fail(`no file skills/lead/${f}`);
if (!/^---\nname: lead\n/.test(read("skills/lead/SKILL.md"))) fail("skills/lead/SKILL.md does not start with the name `lead`");
if (!/^---\nname: onus\n/.test(read("skills/onus/SKILL.md"))) fail("skills/onus/SKILL.md does not start with the name `onus`");
for (const f of want.filter((x) => /^(workflows|approaches)\//.test(x) && !/INDEX|TEMPLATE/.test(x))) {
  const r = sh(ROOT, "node", [ONUS, "workflow", `skills/lead/${f}`]);
  if (r.exit !== 0) fail(`onus workflow skills/lead/${f}: exit ${r.exit}: ${r.all.trim()}`);
}
const c = sh(ROOT, "npm", ["run", "check", "--silent"]);
if (c.exit !== 0) fail(`npm run check: exit ${c.exit}: ${c.all.trim().split("\n").slice(-5).join(" | ")}`);
console.log("skills/onus/ holds SKILL.md alone; skills/lead/ holds the method, its workflows and its approaches, and each passes its check.");
