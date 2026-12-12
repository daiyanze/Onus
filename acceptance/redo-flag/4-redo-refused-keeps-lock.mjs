// A --redo that is refused (a check passes now; a bad cap) leaves the old lock and the old CONFIRMED.md as they were.
// A --redo that is made removes the CONFIRMED.md of the old lock, so the new lock needs a new --confirmed.
import { fail, withRepo, LOCK, CONFIRMED } from "./repo.mjs";

withRepo((r) => {
  r.ok("lock", "s1", "--no-tests", "--confirm");
  r.ok("lock", "s1", "--confirmed", "yes, go");
  const lock = r.get(LOCK), confirmed = r.get(CONFIRMED);
  r.put("app.txt", "world\n");
  const passes = r.onus("lock", "s1", "--redo", "--no-tests", "--confirm");
  if (passes.code === 0 || !/2-world\.sh passes before the work/.test(passes.err)) fail(`--redo with a check that passes now is not refused for that check: ${passes.all.trim()}`);
  const cap = r.onus("lock", "s1", "--redo", "--no-tests", "--max-runs", "0");
  if (cap.code === 0 || !/--max-runs needs a positive integer/.test(cap.err)) fail(`--redo with --max-runs 0 is not refused for the cap: ${cap.all.trim()}`);
  if (r.get(LOCK) !== lock || r.get(CONFIRMED) !== confirmed) fail("a refused --redo changed LOCK.json or CONFIRMED.md");
  r.put("app.txt", "nothing yet\n");
  r.ok("lock", "s1", "--redo", "--no-tests");
  if (r.get(LOCK) === lock) fail("--redo did not write a new lock");
  if (r.get(CONFIRMED) !== null) fail("--redo with no --confirm kept the CONFIRMED.md of the old lock");
  r.ok("lock", "s1", "--redo", "--no-tests", "--confirm");
  const commit = r.onus("lock", "s1", "--confirmed", "yes, again");
  if (commit.code !== 0 || !/confirmed: lock/.test(commit.out)) fail(`--confirmed after --redo fails: ${commit.all.trim()}`);
});

console.log("A refused --redo keeps the old lock; a made --redo removes the old CONFIRMED.md.");
