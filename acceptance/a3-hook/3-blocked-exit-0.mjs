// Criterion 3: on branch `onus/s1`, with a failing check and a BLOCKED.md
// that holds its three fields, `onus verify --hook` gives exit 0. A
// BLOCKED.md with a field missing does not stop the hook: exit 2.
import { check, repo, wantExit } from "./lib.mjs";

check(() => {
  const r = repo("onus/s1");
  r.put("acceptance/s1/BLOCKED.md", "criterion: app.txt says hello\n");
  r.today(1, "verify", "s1"); // held before the work: one field of three is fail, not blocked
  const partial = r.hook();
  r.put("acceptance/s1/BLOCKED.md", "criterion: app.txt says hello\nmissing: the word\ntried: nothing\n");
  r.today(3, "verify", "s1"); // held before the work: the three fields give blocked
  wantExit(r.hook(), 0, "a failing check and BLOCKED.md with criterion, missing and tried");
  wantExit(partial, 2, "a failing check and BLOCKED.md with one field of three");
  return "onus verify --hook on branch onus/s1 gives exit 0 with a failing check and a BLOCKED.md of three fields, and exit 2 when BLOCKED.md lacks two of them";
});
