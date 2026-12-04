// The lines of COVERAGE.md are in evidence/<sprint>.md above the results, each
// with its mark, when the sprint passes and when it does not. A sprint with no
// COVERAGE.md still locks and verifies (true today; it must stay true).
import { BYE, HELLO, aboveResults, check, coverage, exits, fail, missingAbove, repo } from "./lib.mjs";

const NOT_COVERED = ["The export keeps the order of the rows.", "A locked account gets no mail."];
const NOT_VERIFIED = ["The hosted gate refuses a red pull request."];

check(() => {
  const plain = repo();
  plain.plan("none", { "1-hello.sh": HELLO });
  plain.work("hello\n");
  const p = plain.onus("verify", "none", "--base", "main");
  if (p.code !== 0) fail(`a sprint with no COVERAGE.md must lock and verify: exit ${p.code}, "${p.last}" (${p.err})`);
  aboveResults(plain.evidence("none"));

  const pass = repo();
  pass.plan("s1", { "1-hello.sh": HELLO }, coverage(NOT_COVERED, NOT_VERIFIED));
  pass.work("hello\n");
  exits(pass.onus("verify", "s1", "--base", "main"), 0, "a sprint that passes");

  const red = repo();
  red.plan("s2", { "1-hello.sh": HELLO, "2-bye.sh": BYE }, coverage(NOT_COVERED, NOT_VERIFIED));
  red.work("hello\n");
  exits(red.onus("verify", "s2", "--base", "main"), 1, "a sprint with one check that fails");

  for (const [what, text] of [["a sprint that passes", pass.evidence("s1")], ["a sprint that fails", red.evidence("s2")]]) {
    const top = aboveResults(text);
    const gone = [...missingAbove(top, "not covered", NOT_COVERED).map((s) => `not covered: ${s}`), ...missingAbove(top, "not verified", NOT_VERIFIED).map((s) => `not verified: ${s}`)];
    if (gone.length) fail(`${what}: the evidence does not hold these lines of COVERAGE.md above the results: ${gone.join(" | ")}`);
  }
  return "ok: the evidence holds 2 `not covered` and 1 `not verified` lines of COVERAGE.md above the results, for a sprint that passes and one that fails; a sprint with no COVERAGE.md locks and verifies";
});
