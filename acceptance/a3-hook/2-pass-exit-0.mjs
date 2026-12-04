// Criterion 2: on branch `onus/s1`, after the work, `onus verify --hook`
// gives exit 0. Before the work it gave exit 2 in the same repository, so a
// hook that always says 0 does not pass.
import { check, repo, wantExit } from "./lib.mjs";

check(() => {
  const r = repo("onus/s1");
  const before = r.hook();
  r.work();
  r.today(0, "verify", "s1"); // held before the work: the check passes now
  wantExit(r.hook(), 0, "after the work on branch onus/s1");
  wantExit(before, 2, "before the work on branch onus/s1");
  return "onus verify --hook on branch onus/s1 gives exit 2 before the work and exit 0 after it";
});
