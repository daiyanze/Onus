// Criterion 4: on a branch that names no sprint, `onus verify --hook` gives
// exit 0 and no output, though the repository holds a locked sprint whose
// check fails. The same on a branch `onus/<name>` when that sprint has no lock.
import { check, repo, wantSilent } from "./lib.mjs";

check(() => {
  const r = repo("feature/other");
  r.today(1, "verify", "s1"); // held before the work: the locked sprint fails
  wantSilent(r.hook(), "branch feature/other, no ONUS_SPRINT");
  r.git("checkout", "-q", "main");
  wantSilent(r.hook(), "branch main, no ONUS_SPRINT");
  r.git("checkout", "-q", "-b", "onus/s9", "feature/other");
  wantSilent(r.hook(), "branch onus/s9, a sprint with no lock");
  wantSilent(r.hook({ ONUS_SPRINT: "s9" }), "ONUS_SPRINT=s9, a sprint with no lock");
  return "onus verify --hook gives exit 0 and no output on a branch that names no sprint, and for a sprint with no lock";
});
