// level: surface
// `onus ci` runs all, also with a run log beside it: the work and its evidence are committed; two verifies on that
// state run the check 1 time; then `onus ci --base main` runs the check again in the repository (the check passes
// one more time: 2) and the test command again.
import { check, done, fail, twice } from "./lib.mjs";

check(() => {
  const f = done();
  f.onus("verify", "s1");
  f.commit("evidence", "evidence");
  const passes = f.seen("passes");
  const second = f.onus("verify", "s1");
  if (f.seen("passes") !== passes || passes !== 1) fail(`a second onus verify on the same state that passed ran the check again: the check counts ${f.seen("passes")} runs, wanted 1 (${second.short})`);
  const tests = f.seen("tests");
  const r = f.onus("ci", "--base", "main");
  if (f.seen("passes") !== 2 || f.seen("tests") <= tests || !/^ci: s1: /m.test(r.all)) fail(`onus ci --base main with a pass line in the run log: wanted the check at 2 runs and the tests run again; got ${f.seen("passes")} runs, tests ${tests} -> ${f.seen("tests")}, ${r.short}`);
  return `with a pass line for the state in the run log, onus ci ran the check again (2 runs) and the tests: ${r.all.split("\n").find((l) => l.startsWith("ci: s1:"))}`;
});
