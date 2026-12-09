// level: surface
// One `onus verify` in a fixture repository writes a run log line that holds the milliseconds of each check and of
// the test command: 3-slow.sh (sleeps 600 ms) at 550 ms or more, 4-mid.sh (400), 1-quick.sh (200), 2-instant.sh
// (no sleep) each with its own number, and the test command (sleeps 300 ms) at 250 ms or more.
import { badTimes, check, done, fail, pass, timesIn } from "./lib.mjs";

check(() => {
  const f = done();
  pass(f);
  const log = f.log();
  if (log.length !== 1) fail(`one onus verify wrote ${log.length} run log lines, wanted 1`);
  const bad = badTimes(log[0]);
  if (bad) fail(`the run log line: ${bad}; the line: ${JSON.stringify(log[0])}`);
  const { checks, tests } = timesIn(log[0]);
  return `the run log line of onus verify holds the ms of each check (${Object.entries(checks).map(([n, ms]) => `${n} ${ms}`).join(", ")}) and of the test command (${tests})`;
});
