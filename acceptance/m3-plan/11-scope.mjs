// level: structure
// Criterion: besides `acceptance/m3-plan/` and `evidence/`, only
// `docs/plans/assurance-layer.md` changes (so no new skill, no new dependency).
// The range ends at the last commit that touches evidence/m3-plan.md, so that
// later requests of the sprint do not count; with no such commit, at the
// working tree with its new files.
import { spawnSync } from "node:child_process";
import { PLAN, ROOT, base, changed, fail, ok } from "./lib.mjs";

const b = base();
const ev = spawnSync("git", ["log", "-1", "--format=%H", "--", "evidence/m3-plan.md"], { cwd: ROOT, encoding: "utf8" }).stdout.trim();
let files;
if (ev) {
  const d = spawnSync("git", ["diff", "--name-only", b, ev], { cwd: ROOT, encoding: "utf8" });
  if (d.status !== 0) fail(`setup: git diff ${b} ${ev}: ${d.stderr.trim()}`);
  files = d.stdout.split("\n").filter(Boolean);
} else files = changed(b);
const end = ev ? ev.slice(0, 12) : "the working tree";
const other = files.filter((f) => !f.startsWith("acceptance/m3-plan/") && !f.startsWith("evidence/") && f !== PLAN);
if (other.length) fail(`files other than the plan, acceptance/m3-plan/ and evidence/ differ from ${b} to ${end}: ${other.join(", ")}`);
if (!files.includes(PLAN)) fail(`${PLAN} does not differ from ${b} to ${end}`);
ok(`From ${b.slice(0, 12)} to ${end}, only the plan, acceptance/m3-plan/ and evidence/ changed: no skill, script or dependency.`);
