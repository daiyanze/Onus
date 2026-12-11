// level: surface
// The other copy that `onus ci --setup` makes: the copy of the head where the changed test
// files run. The setup passes in the copy of the plan commit and fails in the copy of the head
// (a file the work adds), and the line must name that copy by the path `pwd` gives there.
import { join } from "node:path";
import { HELLO, check, fail, namesRealCopy, repo, setupFails, temps, tmp } from "./lib.mjs";

check(() => {
  const f = repo({ base: { "t.test.sh": "exit 0\n" } });
  f.plan("s1", { "1-hello.sh": HELLO }, "--tests", "sh t.test.sh");
  f.put("a.txt", "hello\n");
  f.put("t.test.sh", "# changed by the work\nexit 0\n");
  f.put("head-only.txt", "the setup fails where this file is\n");
  f.commit("work");
  f.prove("s1");
  const seen = [];
  for (const t of temps()) {
    const log = join(tmp(), "log");
    const r = f.cli({ ...t.extra, RC_LOG: log }, "ci", "--base", "main", "--setup", setupFails("[ -f head-only.txt ]"));
    if (r.code !== 1) fail(`onus ci with a setup that fails in the copy of the head, with ${t.name}: wanted exit 1, got ${r.code} ("${r.last}"); ${r.all.trim().slice(-300)}`);
    seen.push(namesRealCopy(r, log, `onus ci --setup in the copy of the head, with ${t.name}`));
  }
  return `onus ci --setup names the copy of the head (where changed tests run) by the path pwd gives there, with the machine's temp folder and with a linked TMPDIR ("${seen[0]}")`;
});
