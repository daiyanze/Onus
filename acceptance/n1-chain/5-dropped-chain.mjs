// Lock chain: `dropped` is not less. A fault of `dropped` gets a tamper line
// that names it.
import { rmSync } from "node:fs";
import { join } from "node:path";
import { check, fixture, honest, wantVerifyTamper } from "./lib.mjs";

check(() => {
  const f = honest();
  f.put("acceptance/s1/2-passes.sh", 'echo "passes now"\n');
  const add = f.onus("lock", "s1", "--add", "2-passes.sh");
  if (add.code !== 1) fixture(`onus lock s1 --add 2-passes.sh gave exit ${add.code}, not 1: ${add.short}`);
  rmSync(join(f.root, "acceptance/s1/2-passes.sh"));
  if (f.lock().dropped !== 1) fixture(`onus lock --add of a passing check did not give dropped 1 (${f.lock().dropped})`);
  f.commit("lock: one finding dropped", "acceptance");
  const lock = f.lock();
  delete lock.dropped;
  f.setLock(lock);
  f.commit("lock: the dropped count taken out");
  wantVerifyTamper(f.verify(), "dropped less in a later version of the lock", "dropped");
  return "a later version of the lock with less dropped gives tamper, with a tamper line that names dropped";
});
