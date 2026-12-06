// A change of `testsAtLock` after the plan commit gives tamper.
import { check, fail, plannedWithTests, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  plannedWithTests(f, "echo broken; exit 1");
  const lock = f.lock();
  if (!lock.testsAtLock) fail("the lock has no testsAtLock to change");
  f.setLock({ ...lock, testsAtLock: { exit: 0, output: "all good" } });
  f.commit("lock: the tests at the lock rewritten");
  f.put("app.txt", "hello\n");
  f.commit("work");
  const r = f.verify();
  const last = r.out.trimEnd().split("\n").pop();
  if (r.code !== 2 || !last.startsWith("verify: tamper")) fail(`wanted exit 2 and "verify: tamper"; got exit ${r.code}, "${last}"`);
  return "a change of testsAtLock after the plan commit gives tamper (exit 2, verify: tamper)";
});
