// level: surface
// `onus ci --base main` on a pull request that touches one sprint, with a work
// commit before its plan commit: the sprint is tamper, with the line "work
// before the plan commit" for that file. And scripts/onus.mjs stays at 360 lines or fewer.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, earlyWork, fail, wantEarlyTamper } from "./lib.mjs";

check(() => {
  const f = earlyWork();
  const r = f.ci();
  const lines = wantEarlyTamper(r, "onus ci on one sprint with a work commit (b.txt) before the plan commit");
  if (lines.some((l) => /a\.txt/.test(l))) fail(`the work after the plan commit (a.txt) is named as work before it: ${lines.join(" | ")}`);
  const n = readFileSync(join(ROOT, "scripts", "onus.mjs"), "utf8").trimEnd().split("\n").length;
  if (n > 360) fail(`scripts/onus.mjs has ${n} lines, more than 360`);
  return `onus ci on one sprint with a work commit before the plan commit: exit ${r.code}, "ci: s1: tamper", "${lines[0].trim()}"; scripts/onus.mjs has ${n} lines (360 or fewer)`;
});
