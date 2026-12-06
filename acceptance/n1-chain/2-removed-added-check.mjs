// Test: the same check removed with its entry gives `tamper`. The lock in the
// work tree is the last version of the chain; a committed one is too.
import { rmSync } from "node:fs";
import { join } from "node:path";
import { check, more, wantCi, wantVerifyTamper } from "./lib.mjs";

check(() => {
  const f = more();
  f.git("checkout", "-q", "-b", "gone");
  rmSync(join(f.root, "acceptance/s1/2-bye.sh"));
  const lock = f.lock();
  delete lock.files["2-bye.sh"];
  lock.added = lock.added.filter((a) => a.file !== "2-bye.sh");
  f.setLock(lock);
  wantVerifyTamper(f.verify(), "onus verify with the added check and its entry removed in the work tree", "lock entry changed: 2-bye.sh");
  f.commit("remove the added check and its entry");
  wantVerifyTamper(f.verify(), "onus verify with the added check and its entry removed in a commit", "lock entry changed: 2-bye.sh");
  wantCi(f.ci("gone", "--base", "main"), 2, "tamper", "onus ci with the added check and its entry removed");
  return "an added check removed with its entry gives tamper (lock entry changed: 2-bye.sh) in onus verify, from the work tree and from a commit, and in onus ci";
});
