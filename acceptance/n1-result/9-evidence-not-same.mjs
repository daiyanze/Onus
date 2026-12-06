// `onus verify` with the tests still failing, with another output: the evidence says that they failed at the lock too
// and that the output is not the same.
import { check, fail, plannedWithTests, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  plannedWithTests(f, "cat app.txt; exit 1");
  f.put("app.txt", "hello\n");
  f.commit("work");
  const r = f.verify();
  const part = r.evidence.split(/^## /m).find((p) => p.startsWith("Project tests: FAIL")) ?? "";
  const line = part.split("\n").find((l) => /at the lock/i.test(l) && /not the same|differ|changed|other/i.test(l));
  if (r.code === 0 || !line) fail(`wanted verify not to pass and, under "Project tests: FAIL", a line that says the tests failed at the lock too with another output; got exit ${r.code}, part: ${JSON.stringify(part.slice(0, 300)) || "(none)"}`);
  return `onus verify with the tests failing with another output than at the lock: the evidence says "${line.trim()}"`;
});
