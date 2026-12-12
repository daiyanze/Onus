// Before the plan commit, `onus lock <sprint> --redo` with the flags of a first lock replaces the lock: the corrected check,
// a new check and the new flags (--tests, --confirm, caps) are in the new lock; a removed check is not.
import { rmSync } from "node:fs";
import { join } from "node:path";
import { fail, withRepo } from "./repo.mjs";

withRepo((r) => {
  r.ok("lock", "s1", "--no-tests", "--confirm");
  const old = r.lockOf();
  r.put("acceptance/s1/1-hello.sh", '# app.txt says hello there\ngrep -q "hello there" app.txt && echo "app.txt says hello there"\n');
  r.put("acceptance/s1/3-bang.sh", '# app.txt says bang\ngrep -q bang app.txt && echo "app.txt says bang"\n');
  const out = r.ok("lock", "s1", "--redo", "--tests", "node -e 0", "--max-runs", "7");
  const now = r.lockOf();
  if (!/^locked: 3 checks, lock /m.test(out.out)) fail(`--redo printed no "locked: 3 checks": ${out.all.trim()}`);
  if (now.tests !== "node -e 0" || now.caps?.runs !== 7) fail(`the new lock does not hold the new flags: tests ${JSON.stringify(now.tests)}, runs ${now.caps?.runs}`);
  if (now.confirm === true) fail("the new lock wants a confirmation, but the --redo had no --confirm");
  if (now.files["1-hello.sh"] === old.files["1-hello.sh"]) fail("the new lock holds the old hash of the corrected check 1-hello.sh");
  if (!now.files["3-bang.sh"]) fail("the new lock does not hold the new check 3-bang.sh");
});

withRepo((r) => {
  r.ok("lock", "s1", "--tests", "node -e 0", "--max-runs", "4");
  rmSync(join(r.root, "acceptance/s1/2-world.sh"));
  const out = r.ok("lock", "s1", "--redo", "--no-tests", "--confirm");
  const now = r.lockOf();
  if (!/^locked: 1 checks, lock /m.test(out.out)) fail(`--redo printed no "locked: 1 checks": ${out.all.trim()}`);
  if (now.files["2-world.sh"] || now.checks.some((c) => c.file === "2-world.sh")) fail("the new lock still holds the removed check 2-world.sh");
  if (now.tests !== null || now.confirm !== true || now.caps?.runs === 4) fail(`the new lock keeps flags of the old lock: tests ${JSON.stringify(now.tests)}, confirm ${now.confirm}, runs ${now.caps?.runs}`);
  if (!/The checks, for the person:/.test(out.out)) fail("--redo --confirm did not print the list for the person");
});

console.log("Before the plan commit, onus lock --redo replaces the lock with the current checks and only the flags of the redo.");
