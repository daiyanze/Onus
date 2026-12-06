// The lead's choice: a commit after the plan commit where the lock is not
// there is a fault, also when a later commit puts the same lock back.
import { check, honest, LOCK, wantVerifyTamper } from "./lib.mjs";

check(() => {
  const f = honest();
  const text = f.read(LOCK);
  f.git("rm", "-q", LOCK);
  f.git("commit", "-q", "-m", "remove the lock");
  f.put(LOCK, text);
  f.commit("put the same lock back", LOCK);
  wantVerifyTamper(f.verify(), "a commit after the plan commit with no lock");
  return "a commit after the plan commit where the lock is not there gives tamper in onus verify, when a later commit puts the same lock back";
});
