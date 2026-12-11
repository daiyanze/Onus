// level: surface
// A lock with `--confirm` and a plan commit with no CONFIRMED.md: after the work, `onus verify` ends with exit 2
// and a `tamper:` line about the confirmation, and `onus ci --base main` does not pass. A confirmation after the
// plan commit does not help: not `--confirmed` then, and not a CONFIRMED.md of this lock that is put back then.
import { CONFIRMED, fail, fixture, fixtureError, lock, tamperFault, work } from "./lib.mjs";
const f = fixture();
let msg = null;
try {
  const l = lock(f, "--confirm");
  if (l.fault) fail(l.fault);
  f.onus("lock", "s1", "--confirmed", "ok, go");
  const good = f.get(CONFIRMED); // the confirmation of this lock, as the script writes it; the plan commit does not get it
  f.remove(CONFIRMED);
  f.commit("plan: s1");
  work(f);
  msg = tamperFault(f.onus("verify", "s1", "--base", "main"), "verify");
  if (msg) msg = `with a lock that wants a confirmation and no CONFIRMED.md in the plan commit, ${msg}`;
  if (!msg) {
    if (good === null) fixtureError("onus lock s1 --confirmed wrote no CONFIRMED.md, and verify knows the confirmation rule");
    f.onus("lock", "s1", "--confirmed", "ok, late"); // refused or not: it must not help
    f.commit("late");
    f.put(CONFIRMED, good);
    f.commit("the confirmation, after the work");
    msg = tamperFault(f.onus("verify", "s1", "--base", "main"), "verify") ?? tamperFault(f.onus("ci", "--base", "main"), "ci");
    if (msg) msg = `with a CONFIRMED.md of the lock that came after the plan commit, ${msg}`;
  }
} finally { f.done(); }
if (msg) fail(msg);
console.log("A lock with --confirm and no confirmation in the plan commit is tamper for onus verify and onus ci; a confirmation after the plan commit does not count.");
