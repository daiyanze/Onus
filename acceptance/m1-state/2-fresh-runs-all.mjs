// level: surface
// `--fresh` runs all: after two `onus verify` on the same state (the second runs no check), `onus verify s1 --fresh`
// runs the check (it counts 2 runs) and the test command again, and passes.
import { check, done, fail, twice } from "./lib.mjs";

check(() => {
  const f = done();
  twice(f);
  const tests = f.seen("tests");
  const r = f.onus("verify", "s1", "--fresh");
  if (f.seen("passes") !== 2 || f.seen("tests") !== tests + 1 || r.code !== 0 || !r.result.startsWith("verify: pass")) fail(`onus verify s1 --fresh: wanted the check at 2 runs, one more test run, pass; got ${f.seen("passes")} runs, tests ${tests} -> ${f.seen("tests")}, exit ${r.code}, "${r.result}"`);
  return `two verifies on one state run the check 1 time; with --fresh it shows 2, the tests run again, and the result is pass`;
});
