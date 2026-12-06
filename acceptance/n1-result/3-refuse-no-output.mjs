// A check that ends with exit 0 and no output is refused at `onus lock`, with the reason `no output`, and no lock is made.
import { check, repo, wantRefused } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-silent.sh", "exit 0\n");
  wantRefused(f, f.onus("lock", "s1"), "1-silent.sh", "no output", "a check with exit 0 and no output");
  return "onus lock refuses a check that ends with exit 0 and no output: exit not 0, a line names the file and \"no output\", no LOCK.json";
});
