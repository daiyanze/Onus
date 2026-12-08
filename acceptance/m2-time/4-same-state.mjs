// level: surface
// The rule of the same state holds with the new lines: after an `onus verify` that passes and writes a line with
// the ms of each check and of the test command, a second `onus verify` on the same state runs no check (2-instant.sh
// counts 1 run), passes and adds no line. When that pass line is made old (the times taken out), a third verify on
// the same state still runs no check. A change of one work file, then `onus verify`: the checks run (2 runs).
import { writeFileSync } from "node:fs";
import { OLD_KEYS, badTimes, check, done, fail, pass } from "./lib.mjs";

check(() => {
  const f = done();
  pass(f);
  const bad = badTimes(f.log()[0] ?? {});
  if (bad) fail(`the first onus verify wrote no new line with times: ${bad}`);
  const log = f.logText();
  const second = pass(f);
  if (f.runs() !== 1) fail(`a second onus verify on the same state ran the checks again (2-instant.sh counts ${f.runs()} runs): ${second.short}`);
  if (f.logText() !== log) fail("a second onus verify on the same state wrote a run log line");
  const old = f.logText().split("\n").filter(Boolean).map((l) => JSON.stringify(Object.fromEntries(OLD_KEYS.map((k) => [k, JSON.parse(l)[k]])))).join("\n") + "\n";
  writeFileSync(f.logPath(), old);
  pass(f);
  if (f.runs() !== 1) fail(`with the pass line made old (no times), onus verify on the same state ran the checks again (${f.runs()} runs)`);
  f.put("app.txt", "hello again\n");
  f.commit("change");
  pass(f);
  if (f.runs() !== 2) fail(`after a change of app.txt, onus verify did not run the checks (2-instant.sh counts ${f.runs()} runs, wanted 2)`);
  return "with lines that hold times: the same state runs no check (also from an old line), a changed state runs them";
});
