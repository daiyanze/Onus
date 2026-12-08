// level: surface
// The same for a kept check (approach refactor, `--keep`): it passes at the lock and after the work, and in the
// clean copy of the plan commit it ends only by the timeout. `onus ci` gives fail (exit 1) with a line that names the
// kept check and the timeout, and no tamper line ("a kept check fails at the plan commit" is tamper).
import { SLEEPS, TIMEOUT, check, repo, shCheck, wantRefusedFail } from "./lib.mjs";

check(() => {
  const f = repo({ base: { ".onus/approaches/refactor.md": "# Approach: refactor\n" } });
  f.plan("s1", {
    "1-kept.sh": `test -f marker && { echo "the work tree"; exit 0; }\n${SLEEPS}\n`,
    "2-hello.sh": shCheck('echo "a.txt does not say hello"; exit 1'),
  }, "--no-tests", "--approach", "refactor", "--keep", "1-kept.sh");
  f.work("s1", { "a.txt": "hello\n" });
  const r = f.run("ci", "--base", "main", "--timeout", TIMEOUT);
  wantRefusedFail(r, "s1", [["1-kept.sh", ["timeout", "timed out"]]], "onus ci with a kept check");
  return 'onus ci: a kept check that ends by a timeout in the copy of the plan commit gives "ci: s1: fail" (exit 1), a line with the check and "timeout", no tamper line';
});
