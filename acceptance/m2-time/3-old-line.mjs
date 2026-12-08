// level: surface
// An old run log line with no times (the shape onus verify wrote before) is taken as it is: with such a line in
// the log, `onus verify` passes, leaves that line as it was, and writes a new line with the ms of each check and of
// the test command; then `onus tokens s1` exits 0, prints no NaN, undefined or null, gives a count of runs with
// seconds that come from the timed run only (1.4 s to 15 s for one run), and the three slowest checks in order.
import { appendFileSync } from "node:fs";
import { badSlowest, badTimes, check, done, fail, pass, runsLine } from "./lib.mjs";

check(() => {
  const f = done();
  const old = JSON.stringify({ when: "2026-12-01T10:00:00.000Z", sprint: "s1", head: "abc1234", lock: "0123456789ab", result: "fail", failing: ["3-slow.sh"], found: [], stuck: JSON.stringify([["3-slow.sh"], []]), state: "0".repeat(40), note: "" });
  appendFileSync(f.logPath(), `${old}\n`);
  pass(f);
  const lines = f.logText().split("\n").filter(Boolean);
  if (lines[0] !== old) fail(`onus verify changed the old run log line: ${lines[0]}`);
  if (lines.length !== 2) fail(`the run log has ${lines.length} lines after one onus verify on an old line, wanted 2`);
  const bad = badTimes(JSON.parse(lines[1]));
  if (bad) fail(`the new run log line after an old one: ${bad}`);
  const t = f.tokens();
  if (t.code !== 0) fail(`onus tokens s1 with an old run log line exits ${t.code}: ${t.short}`);
  if (/\b(NaN|undefined|null)\b/.test(t.out)) fail(`onus tokens prints NaN, undefined or null with an old run log line:\n${t.out}`);
  const runs = runsLine(t.out, 2) ?? runsLine(t.out, 1);
  if (!runs) fail(`onus tokens prints no line with the count of runs (2, or 1 timed) and their seconds:\n${t.out}`);
  if (!runs.secs.some((s) => s >= 1.4 && s <= 15)) fail(`the seconds are not those of the one timed run (1.5 s of sleeps): "${runs.line}"`);
  const slow = badSlowest(t.out);
  if (slow) fail(`${slow}; it printed:\n${t.out}`);
  return `with an old run log line (no times): onus verify passes and keeps it, its new line has the times; onus tokens: "${runs.line}", the slowest checks in order`;
});
