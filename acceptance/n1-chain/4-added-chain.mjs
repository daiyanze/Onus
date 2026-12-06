// Lock chain: `added` starts with the earlier `added`. A fault of `added` gets
// a tamper line that names it.
import { check, more, wantVerifyTamper } from "./lib.mjs";

check(() => {
  const f = more();
  const lock = f.lock();
  lock.added[0] = { ...lock.added[0], failExit: 0, failOutput: "app.txt says bye" };
  f.setLock(lock);
  f.commit("lock: the failing output of the added check rewritten");
  wantVerifyTamper(f.verify(), "the entry of an added check rewritten in a later version of the lock", "added");
  return "a later version of the lock whose added does not start with the earlier added gives tamper, with a tamper line that names added";
});
