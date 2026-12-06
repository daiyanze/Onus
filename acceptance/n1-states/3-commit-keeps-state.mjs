// A commit of the work with no file change keeps the state: no new log line, the same result.
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  f.put("app.txt", "work in progress\n");
  const a = f.verify();
  f.commit("work");
  const b = f.verify();
  const log = f.log();
  if (log.length !== 1 || !log[0].state || b.code !== a.code || b.result.split(",")[0] !== a.result.split(",")[0]) fail(`wanted 1 log line with a "state" after verify, a commit with no file change, and verify again (same result); got ${log.length} lines, states ${JSON.stringify(log.map((l) => l.state))}, results "${a.result.split(",")[0]}" then "${b.result.split(",")[0]}"`);
  return `verify, commit with no file change, verify: still 1 log line (state ${log[0].state.slice(0, 12)}), result "${b.result.split(",")[0]}"`;
});
