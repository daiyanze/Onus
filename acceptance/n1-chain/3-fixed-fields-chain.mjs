// Lock chain: the request, the test command, the first checks, `removes`,
// `approach` and `workflow` are the same in each version. A change that a
// later version takes back is still a fault: the first lock and the file in the
// work tree are the same, but a version between them is not.
import { check, honest, wantVerifyTamper } from "./lib.mjs";

check(() => {
  const f = honest();
  const first = f.lock();
  f.setLock({ ...first, tests: "true" });
  f.commit("lock: a test command that always passes");
  f.setLock(first);
  f.commit("lock: the test command put back");
  wantVerifyTamper(f.verify(), "a test command changed in one version of the lock and put back in the next", "the lock changed after the plan commit");
  return "a version of the lock between the plan commit and the head with another test command gives tamper (the lock changed after the plan commit), when the head has the first one again";
});
