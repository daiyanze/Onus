// An old line with no `state` is a different state: a run with the same failing set writes a new line, with a `state`.
import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  const key = JSON.stringify([["1-hello.sh"], []]);
  const path = resolve(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl"));
  appendFileSync(path, `${JSON.stringify({ when: new Date().toISOString(), sprint: "s1", head: "x", lock: "x", result: "fail", failing: ["1-hello.sh"], found: [], stuck: key })}\n`);
  const r = f.verify();
  const log = f.log();
  if (log.length !== 2 || !log[1].state || r.code !== 1) fail(`wanted, after an old line with no "state" and the same failing set, a new line with a "state" and "fail"; got ${log.length} lines, new state ${JSON.stringify(log[1]?.state)}, exit ${r.code}`);
  return `an old log line with no state counts as a different state: a new line is written (state ${log[1].state.slice(0, 12)})`;
});
