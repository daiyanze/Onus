// level: surface
// In a fixture repository: two runs of `onus verify` on two states (the second after a change of notes.txt), then
// `onus tokens s1`. It prints the count of runs, 2, with their seconds (a total of at least 3 s, the sleeps of two
// runs, or one figure of at least 1.4 s for each run), and the three slowest checks, slowest first: 3-slow.sh,
// 4-mid.sh, 1-quick.sh (not 2-instant.sh).
import { badSlowest, check, done, fail, fixture, pass, runsLine } from "./lib.mjs";

check(() => {
  const f = done();
  pass(f);
  f.put("notes.txt", "two\n");
  f.commit("notes");
  pass(f);
  if (f.log().length !== 2) fixture(`two onus verify on two states wrote ${f.log().length} run log lines, wanted 2`);
  const t = f.tokens();
  if (t.code !== 0) fail(`onus tokens s1 exits ${t.code}: ${t.short}`);
  const runs = runsLine(t.out, 2);
  if (!runs) fail(`onus tokens prints no line with the count of runs (2) and their seconds; it printed:\n${t.out}`);
  const total = runs.secs.some((s) => s >= 3 && s <= 30);
  const each = runs.secs.filter((s) => s >= 1.4 && s <= 15).length >= 2;
  if (!total && !each) fail(`the seconds of the 2 runs are not right (the sleeps alone are 1.5 s a run): "${runs.line}"`);
  const bad = badSlowest(t.out);
  if (bad) fail(`${bad}; it printed:\n${t.out}`);
  return `onus tokens after 2 runs on 2 states: "${runs.line}"; the slowest checks 3-slow.sh, 4-mid.sh, 1-quick.sh in that order`;
});
