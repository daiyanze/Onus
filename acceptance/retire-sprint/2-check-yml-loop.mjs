// level: surface
// The script of the step "Each locked check of each sprint still passes" of .github/workflows/check.yml, run in a
// fixture folder: s1 has a check that fails, s2 one that passes, s10 one that passes. With no line, the script
// fails at s1. With "- acceptance/s1/: ...", it passes, says SKIP for the check of s1, and still runs s10 and s2.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { ROOT, fail, temp, put, sh, clean } from "./lib.mjs";
const wf = parse(readFileSync(join(ROOT, ".github/workflows/check.yml"), "utf8"));
const step = Object.values(wf.jobs).flatMap((j) => j.steps ?? []).find((s) => s.name === "Each locked check of each sprint still passes");
if (!step?.run) { console.log("fixture error: check.yml has no step \"Each locked check of each sprint still passes\""); process.exit(2); }
const dir = temp(), home = temp();
try {
  put(dir, "acceptance/s1/1-x.mjs", 'console.log("x fails"); process.exit(1);\n');
  put(dir, "acceptance/s2/1-y.mjs", 'import { writeFileSync } from "node:fs"; writeFileSync("ran-s2", ""); console.log("y passes");\n');
  put(dir, "acceptance/s10/1-z.mjs", 'import { writeFileSync } from "node:fs"; writeFileSync("ran-s10", ""); console.log("z passes");\n');
  const run = () => sh(dir, "bash", ["-e", "-c", step.run], { HOME: home });
  let r = run();
  if (r.exit === 0) { console.log(`fixture error: the step passes with a failing check: ${r.all}`); process.exit(2); }
  put(dir, "acceptance/RETIRED.md", "- acceptance/s1/: the whole sprint.\n");
  r = run();
  if (r.exit !== 0) fail(`with "- acceptance/s1/: ..." in RETIRED.md the step still fails (exit ${r.exit}): ${r.all.trim()}`);
  if (!/SKIP acceptance\/s1\/1-x\.mjs/.test(r.all)) fail(`the step does not say SKIP for acceptance/s1/1-x.mjs: ${r.all.trim()}`);
  if (/SKIP acceptance\/s(2|10)\//.test(r.all)) fail(`the step skips a check of another sprint: ${r.all.trim()}`);
  put(dir, "acceptance/s10/1-z.mjs", 'console.log("z fails"); process.exit(1);\n');
  r = run();
  if (r.exit === 0) fail("the line of s1 also retires s10: the step passes with a failing check of s10");
} finally { clean(dir); clean(home); }
console.log('The CI step skips each check file of a sprint on a line "- acceptance/<sprint>/: <reason>", and runs the others.');
