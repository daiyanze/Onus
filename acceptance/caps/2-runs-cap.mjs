// The runs cap: each verify that the run log records is one run (a repeat for the same state is none). At the cap, a result that
// is not pass is capped, exit 3, with the line "capped: runs <used> of <cap>", and Onus writes BLOCKED.md (criterion: the cap runs,
// missing: the failing checks, tried: <runs> runs, <minutes> minutes) when there is none. A pass stays pass. The default is 10 runs.
import { fail, lockSprint, withRepo } from "./repo.mjs";

const verify = (r, name, code, result) => {
  const v = r.onus(["verify", name]);
  if (v.code !== code || !new RegExp(`^## onus verify ${name}: ${result}`, "m").test(v.out)) fail(`verify ${name}: exit ${v.code}, expected ${result} with exit ${code}\n${v.out}${v.err}`);
  return v.out;
};

withRepo("onus/r1", (r) => {
  lockSprint(r, "r1", ["--max-runs", "3"]);
  r.commit("plan: r1");
  r.put("app.txt", "hello 1\n");
  verify(r, "r1", 1, "fail");
  verify(r, "r1", 1, "fail"); // the same state: no new run
  r.put("app.txt", "hello 2\n");
  verify(r, "r1", 1, "fail");
  if (r.get("acceptance/r1/BLOCKED.md") !== null) fail("BLOCKED.md is written before the cap");
  r.put("app.txt", "hello 3\n");
  const out = verify(r, "r1", 3, "capped");
  const lines = out.split("\n").filter((l) => /capped: /.test(l));
  if (lines.length !== 1 || !/^(- )?capped: runs 3 of 3$/.test(lines[0])) fail(`the report has no single line "capped: runs 3 of 3":\n${out}`);
  if (!/^- FAIL `2-world\.sh`/m.test(out)) fail(`the capped report does not keep the failing check:\n${out}`);
  const b = r.get("acceptance/r1/BLOCKED.md") ?? fail("no BLOCKED.md after capped");
  if (!/^criterion: the cap runs$/m.test(b)) fail(`BLOCKED.md has no "criterion: the cap runs":\n${b}`);
  if (!/^missing: .*2-world\.sh/m.test(b) || /^missing: .*1-hello/m.test(b)) fail(`BLOCKED.md "missing:" does not name only the failing check:\n${b}`);
  if (!/^tried: 3 runs, [01] minutes$/m.test(b)) fail(`BLOCKED.md has no "tried: 3 runs, 0 minutes":\n${b}`);
  r.put("app.txt", "hello world\n");
  verify(r, "r1", 0, "pass");
});

withRepo("onus/r2", (r) => {
  lockSprint(r, "r2", ["--max-runs", "2"]);
  r.commit("plan: r2");
  const own = "criterion: my own words\nmissing: a server\n";
  r.put("acceptance/r2/BLOCKED.md", own);
  r.put("app.txt", "a\n");
  verify(r, "r2", 1, "fail");
  r.put("app.txt", "b\n");
  verify(r, "r2", 3, "capped");
  if (r.get("acceptance/r2/BLOCKED.md") !== own) fail("a BLOCKED.md that was there is changed");
});

withRepo("onus/r3", (r) => {
  lockSprint(r, "r3");
  r.commit("plan: r3");
  // two failing sets in turn: no "no progress"; the tenth run is the cap
  for (let i = 1; i <= 9; i++) { r.put("app.txt", `${i % 2 ? "hello" : "world"} ${i}\n`); verify(r, "r3", 1, "fail"); }
  r.put("app.txt", "world 10\n");
  const out = verify(r, "r3", 3, "capped");
  if (!/capped: runs 10 of 10$/m.test(out)) fail(`the default cap is not "runs 10 of 10":\n${out}`);
});

console.log("verify counts the runs of the run log, and at --max-runs (default 10) a result that is not pass is capped with exit 3 and a BLOCKED.md.");
