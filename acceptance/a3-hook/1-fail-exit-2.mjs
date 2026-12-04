// Criterion 1: on branch `onus/s1`, with a failing check, `onus verify --hook`
// gives exit 2 and names the check on stderr. The sprint also comes from
// $ONUS_SPRINT on a branch of another name, and a tamper gives exit 2 too.
import { CHECK, check, repo, wantNamed } from "./lib.mjs";

check(() => {
  const byBranch = repo("onus/s1");
  byBranch.today(1, "verify", "s1"); // held before the work: the check fails
  wantNamed(byBranch.hook(), CHECK, "a failing check on branch onus/s1");

  const byEnv = repo("feature/other");
  wantNamed(byEnv.hook({ ONUS_SPRINT: "s1" }), CHECK, "a failing check on branch feature/other with ONUS_SPRINT=s1");

  const changed = repo("onus/s1");
  changed.put(`acceptance/s1/${CHECK}`, 'echo "always"\n');
  changed.today(2, "verify", "s1"); // held before the work: a changed check is tamper
  wantNamed(changed.hook(), CHECK, "a check changed after the lock (tamper) on branch onus/s1");

  return `onus verify --hook gives exit 2 and names ${CHECK} on stderr for a failing check: on branch onus/s1, on another branch with ONUS_SPRINT=s1, and for a check changed after the lock`;
});
