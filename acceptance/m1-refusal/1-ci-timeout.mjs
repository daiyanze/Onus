// level: surface
// `onus ci --base main --timeout 1` on a fixture: check 1 fails with exit 1 at the lock and passes after the work,
// but in the clean copy of the plan commit it ends only by the timeout. The sprint is fail (exit 1), a line names
// 1-slow.sh and the timeout, and no line says tamper. Also: scripts/onus.mjs has 360 lines or fewer.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, SLEEPS, TIMEOUT, check, fail, repo, shCheck, wantRefusedFail } from "./lib.mjs";

check(() => {
  const f = repo();
  f.plan("s1", { "1-slow.sh": shCheck(SLEEPS) });
  f.work("s1", { "a.txt": "hello\n" });
  const r = f.run("ci", "--base", "main", "--timeout", TIMEOUT);
  wantRefusedFail(r, "s1", [["1-slow.sh", ["timeout", "timed out"]]], "onus ci");
  const lines = readFileSync(join(ROOT, "scripts", "onus.mjs"), "utf8").replace(/\n$/, "").split("\n").length;
  if (lines > 360) fail(`scripts/onus.mjs has ${lines} lines, more than 360`);
  return `onus ci: a check that ends by a timeout in the copy of the plan commit gives "ci: s1: fail" (exit 1), a line with the check and "timeout", no tamper line; scripts/onus.mjs has ${lines} lines`;
});
