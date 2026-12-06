// A check that ends by a timeout is refused at `onus lock`, with the reason `timeout`, and no lock is made.
import { check, repo, wantRefused } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-slow.sh", "sleep 5\necho late\nexit 1\n");
  wantRefused(f, f.onus("lock", "s1", "--timeout", "1"), "1-slow.sh", "timeout", "a check that ends by a timeout");
  return "onus lock refuses a check that ends by a timeout: exit not 0, a line names the file and \"timeout\", no LOCK.json";
});
