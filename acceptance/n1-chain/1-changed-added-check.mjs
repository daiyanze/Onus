// Test: a check added with `onus lock --add` and committed, then changed with
// its hash in the lock, gives `tamper` in `onus verify` and in `onus ci`.
import { check, more, wantCi, wantVerifyTamper } from "./lib.mjs";

check(() => {
  const f = more();
  wantCi(f.ci("more", "--base", "main"), 0, "pass", "the honest PR with the added check");
  f.git("checkout", "-q", "-b", "changed");
  f.put("acceptance/s1/2-bye.sh", 'echo "always passes"\n');
  const lock = f.lock();
  lock.files["2-bye.sh"] = f.hash("2-bye.sh");
  f.setLock(lock);
  f.commit("weaken the added check, and its hash in the lock");
  wantVerifyTamper(f.verify(), "onus verify after the added check was changed with its hash", "lock entry changed: 2-bye.sh");
  wantCi(f.ci("changed", "--base", "main"), 2, "tamper", "onus ci after the added check was changed with its hash");
  return "an added check changed with its hash in the lock gives tamper (exit 2, lock entry changed: 2-bye.sh) in onus verify and in onus ci";
});
