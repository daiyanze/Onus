// level: structure
// Files: each workflow file of skills/onus/workflows/ has 40 lines at most; examine.md names ONUS_EXAMINER and
// $ONUS_PROMPT (the new step is there), and sprint.md names examine (the new step is there); `onus workflow`
// accepts examine.md and sprint.md. The part `Examined` of the sprint note is not built: sprint.md and
// scripts/onus-more.mjs do not name it.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { CLI, ENV, ROOT, check, fail, workflow } from "./lib.mjs";

check(() => {
  const dir = join(ROOT, "skills", "onus", "workflows");
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".md"))) {
    const n = readFileSync(join(dir, f), "utf8").replace(/\n$/, "").split("\n").length;
    if (n > 40) fail(`${f} has ${n} lines, wanted 40 at most`);
  }
  const examine = workflow("examine"), sprint = workflow("sprint");
  if (!examine.includes("ONUS_EXAMINER") || !examine.includes("ONUS_PROMPT")) fail("examine.md does not name ONUS_EXAMINER and $ONUS_PROMPT");
  if (!/\bexamine\b/.test(sprint)) fail("sprint.md does not name the workflow examine");
  for (const name of ["examine", "sprint"]) {
    const r = spawnSync("node", [CLI, "workflow", join("skills", "onus", "workflows", `${name}.md`)], { cwd: ROOT, encoding: "utf8", env: ENV });
    if (r.status !== 0) fail(`onus workflow ${name}.md gave exit ${r.status}: ${`${r.stdout}${r.stderr}`.trim()}`);
  }
  if (/\bExamined\b/.test(sprint) || /\bExamined\b/.test(readFileSync(join(ROOT, "scripts", "onus-more.mjs"), "utf8"))) fail("the part Examined of the sprint note is named in sprint.md or scripts/onus-more.mjs; it is not built");
  return "each workflow file has 40 lines at most, examine.md names ONUS_EXAMINER and $ONUS_PROMPT, sprint.md names examine, onus workflow accepts both, and no part Examined is built";
});
