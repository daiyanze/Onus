// level: surface
// The other reasons of `refusal` in the plan proof of `onus ci`: in the clean copy of the plan commit, check 1 ends
// by a signal (it kills itself) and check 2 ends with exit 0 and no output. Each fails with exit 1 at the lock and
// passes after the work. The sprint is fail (exit 1), a line names each check with its reason, and no line says tamper.
import { TIMEOUT, check, repo, shCheck, wantRefusedFail } from "./lib.mjs";

check(() => {
  const f = repo();
  f.plan("s1", { "1-signal.sh": shCheck("kill -9 $$"), "2-silent.sh": shCheck("exit 0") });
  f.work("s1", { "a.txt": "hello\n" });
  const r = f.run("ci", "--base", "main", "--timeout", TIMEOUT);
  wantRefusedFail(r, "s1", [["1-signal.sh", ["signal", "sigkill"]], ["2-silent.sh", ["no output"]]], "onus ci");
  return 'onus ci: a check that ends by a signal and a check with exit 0 and no output in the copy of the plan commit give "ci: s1: fail" (exit 1), a line for each with its reason, no tamper line';
});
