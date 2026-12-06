// The same state with another failing set writes a line. A check that reads an ignored file changes the failing set
// while the state stays the same.
import { check, fail, fixture, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  f.put(".gitignore", "*.tmp\n");
  f.put("acceptance/s1/2-flag.sh", 'test -f flag.tmp && echo "flag.tmp is there"\n');
  const add = f.onus("lock", "s1", "--add", "acceptance/s1/2-flag.sh");
  if (add.code !== 0) fixture(`lock --add: ${add.short}`);
  f.commit("plan: add", "acceptance", ".gitignore");
  f.verify();
  f.put("flag.tmp", "on\n");
  f.verify();
  const log = f.log();
  if (log.length !== 2 || !log[0].state || log[0].state !== log[1].state || JSON.stringify(log[0].failing) === JSON.stringify(log[1].failing)) fail(`wanted 2 log lines with the same "state" and different failing sets; got ${log.length} lines, ${JSON.stringify(log.map((l) => [l.state, l.failing]))}`);
  return `the same state with another failing set writes a new line (failing ${JSON.stringify(log[0].failing)} -> ${JSON.stringify(log[1].failing)})`;
});
