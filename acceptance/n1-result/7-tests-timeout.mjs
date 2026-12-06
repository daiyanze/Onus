// The test command at the lock runs with the same timeout as the checks (`--timeout 1`).
import { check, fail, plannedWithTests, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  const start = Date.now();
  plannedWithTests(f, "sleep 20; echo late; exit 0", "--timeout", "1");
  const secs = (Date.now() - start) / 1000;
  const t = f.lock().testsAtLock;
  if (!t || t.exit === 0 || (t.output ?? "").includes("late") || secs > 15) fail(`wanted testsAtLock with an exit that is not 0 after the timeout of 1 second; got ${JSON.stringify(t)} after ${secs.toFixed(1)} s`);
  return `onus lock --timeout 1 --tests "sleep 20; ..." stops the tests at the timeout (${secs.toFixed(1)} s) and keeps a failing testsAtLock`;
});
