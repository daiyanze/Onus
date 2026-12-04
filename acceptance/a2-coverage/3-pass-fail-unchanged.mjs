// The lines of COVERAGE.md do not change pass or fail: with them, a sprint
// whose checks pass has exit 0 and one with a failing check has exit 1, and
// both result lines count them. COVERAGE.md is locked with the checks: a
// changed or deleted one after the lock is tamper, exit 2 (true today; it
// must stay true).
import { rmSync } from "node:fs";
import { join } from "node:path";
import { BYE, HELLO, check, coverage, fail, repo, wantCounts } from "./lib.mjs";

const NOT_COVERED = ["The export keeps the order of the rows."];
const NOT_VERIFIED = ["The hosted gate refuses a red pull request.", "The mail leaves the hosted queue."];
const COVER = coverage(NOT_COVERED, NOT_VERIFIED);

check(() => {
  for (const [what, change] of [
    ["a line added to", (f) => f.put("acceptance/s1/COVERAGE.md", `${COVER}- not covered: One more sentence.\n`)],
    ["a line taken out of", (f) => f.put("acceptance/s1/COVERAGE.md", coverage(NOT_COVERED, []))],
    ["the delete of", (f) => rmSync(join(f.root, "acceptance/s1/COVERAGE.md"))],
  ]) {
    const f = repo();
    f.plan("s1", { "1-hello.sh": HELLO }, COVER);
    f.work("hello\n");
    change(f);
    f.commit("change the coverage");
    const r = f.onus("verify", "s1", "--base", "main");
    if (r.code !== 2 || !r.stderr.includes("COVERAGE.md")) fail(`${what} COVERAGE.md after the lock must be tamper (exit 2, the file named): exit ${r.code}, "${r.last}" (${r.err})`);
  }

  const pass = repo();
  pass.plan("s1", { "1-hello.sh": HELLO }, COVER);
  pass.work("hello\n");
  const p = pass.onus("verify", "s1", "--base", "main");
  if (p.code !== 0) fail(`a sprint whose checks pass must pass with lines in COVERAGE.md: exit ${p.code}, "${p.last}" (${p.err})`);

  const red = repo();
  red.plan("s2", { "1-hello.sh": HELLO, "2-bye.sh": BYE }, COVER);
  red.work("hello\n");
  const r = red.onus("verify", "s2", "--base", "main");
  if (r.code !== 1) fail(`a sprint with a failing check must fail with lines in COVERAGE.md: exit ${r.code}, "${r.last}" (${r.err})`);

  wantCounts(p, 1, 2, "a sprint that passes (exit 0)");
  wantCounts(r, 1, 2, "a sprint that fails (exit 1)");
  return "ok: with 1 not covered and 2 not verified lines counted, verify still gives exit 0 when the checks pass and exit 1 when one fails; a changed or deleted COVERAGE.md after the lock is tamper (exit 2)";
});
