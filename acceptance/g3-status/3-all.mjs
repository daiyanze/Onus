// Real surface: `onus status --all` on sprint/s1 of the fixture of check 1. The sprints with a lock in the work tree
// (old, r1) or at the head of a branch onus/<sprint> (r2, r3, b1) get one line each with a state word; r4 (no lock)
// gets none. A line with evidence gives its result line: r1 and r2 "pass" and "1 of 1"; b1 "blocked" and "0 of 1",
// and the reason of its BLOCKED.md (its "missing:" or its "criterion:" text). r3 (no evidence) is "locked".
import { BLOCKED, check, fail, namesReq, outLines, sprintRepo, statesOf } from "./lib.mjs";

check(() => {
  const f = sprintRepo();
  const r = f.run("status", "--all");
  const show = `\n${r.all}`;
  if (r.code !== 0) fail(`onus status --all gave exit ${r.code}, wanted 0${show}`);
  const out = outLines(r);
  const row = (name) => {
    const rows = out.filter((l) => namesReq(l, name));
    if (rows.length !== 1) fail(`${rows.length} lines name ${name}; wanted 1${show}`);
    if (!statesOf(rows[0]).length) fail(`the line of ${name} gives no state (not locked, locked, verified or merged): ${rows[0]}${show}`);
    return rows[0];
  };
  const lines = Object.fromEntries(["old", "r1", "r2", "r3", "b1"].map((n) => [n, row(n)]));
  if (out.some((l) => namesReq(l, "r4"))) fail(`onus status --all names r4, which has no lock${show}`);
  for (const n of ["old", "r1", "r2"]) if (!/\bpass\b/.test(lines[n]) || !/\b1 of 1\b/.test(lines[n])) fail(`the line of ${n} does not give the result line of evidence/${n}.md ("pass", "1 of 1"): ${lines[n]}${show}`);
  if (!statesOf(lines.r3).includes("locked") || statesOf(lines.r3).includes("not locked")) fail(`the line of r3 does not say "locked": ${lines.r3}${show}`);
  if (!/\bblocked\b/i.test(lines.b1) || !/\b0 of 1\b/.test(lines.b1)) fail(`the line of b1 does not give the result line of evidence/b1.md ("blocked", "0 of 1"): ${lines.b1}${show}`);
  if (!lines.b1.includes(BLOCKED.missing) && !lines.b1.includes(BLOCKED.criterion)) fail(`the line of b1 does not give the reason of its BLOCKED.md ("${BLOCKED.missing}"): ${lines.b1}${show}`);
  return `onus status --all gives one line for each locked sprint (old, r1, r2, r3, b1; not r4), with state, evidence result and the BLOCKED.md reason: ${lines.b1.trim()}`;
});
