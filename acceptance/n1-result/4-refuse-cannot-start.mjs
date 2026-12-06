// A check that cannot start (a file with no runner and no execute bit) is refused at `onus lock`, with the reason `cannot start`.
import { check, repo, wantRefused } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-start", "#!/bin/sh\nexit 1\n", 0o644);
  wantRefused(f, f.onus("lock", "s1"), "1-start", "cannot start", "a check that cannot start");
  return "onus lock refuses a check that cannot start: exit not 0, a line names the file and \"cannot start\", no LOCK.json";
});
