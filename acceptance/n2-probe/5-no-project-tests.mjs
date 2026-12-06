// Real surface: the probe runs no project tests. The lock has a test command that writes a line to a log each time it
// runs. The log has the same lines before and after `onus probe s1`, and the probe gave its report.
import { join } from "node:path";
import { HELLO, check, fail, fixture, logLines, repo, tmp, wantReport } from "./lib.mjs";

check(() => {
  const log = join(tmp(), "log");
  const f = repo();
  f.plan("s1", { "1-hello.sh": HELLO }, ["--tests", `echo "tests $PWD" >> "${log}"`]);
  f.work("s1", { "a.txt": "hello\n", "extra.txt": "more\n" });
  const before = logLines(log).length;
  if (!before) fixture("the test command did not run at the lock or in verify");
  const r = f.probe({}, "s1");
  wantReport(r, ["extra.txt"], ["a.txt"], "onus probe s1");
  const after = logLines(log);
  if (after.length !== before) fail(`the project tests ran ${after.length - before} times in the probe: ${after.slice(before).join(" | ")}`);
  return `the probe ran no project tests (the test command ran ${before} times before it, 0 times in it)`;
});
