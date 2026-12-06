// A check that is killed by a signal is refused at `onus lock`, with the reason `signal`, and no lock is made.
import { check, repo, wantRefused } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-killed.sh", "echo started\nkill -9 $$\n");
  wantRefused(f, f.onus("lock", "s1"), "1-killed.sh", "signal", "a check killed by a signal");
  return "onus lock refuses a check that is killed by a signal: exit not 0, a line names the file and \"signal\", no LOCK.json";
});
