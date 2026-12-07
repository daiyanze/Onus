// level: surface
// The tamper rules run each time: after two verifies on one state (1 run of the check), the history is made again
// with the same files (one commit holds the checks and the work), so the state and the lock id do not change and
// the last log line is still pass. The next verify gives tamper, exit 2, with
// "tamper: the plan commit holds work: app.txt".
import { check, done, fail, twice } from "./lib.mjs";

check(() => {
  const f = done();
  twice(f);
  const state = f.tree();
  f.git("reset", "-q", "--soft", "main");
  f.git("commit", "-q", "-m", "all in one");
  if (f.tree() !== state) fail("fixture: the state changed with the new history");
  const r = f.onus("verify", "s1");
  if (r.code !== 2 || !r.result.startsWith("verify: tamper") || !r.all.split("\n").includes("tamper: the plan commit holds work: app.txt")) fail(`same state, new history: wanted tamper, exit 2, "tamper: the plan commit holds work: app.txt"; got exit ${r.code}, ${r.short}`);
  return `on a state that passed, a history whose plan commit holds work gives tamper (exit 2, "the plan commit holds work: app.txt")`;
});
