// level: surface
// `onus probe --setup` with a setup that fails names its copy of the head by the path that
// `pwd` gives in that copy (its real path, not a path through a link).
import { join } from "node:path";
import { check, fail, honest, namesRealCopy, setupFails, temps, tmp } from "./lib.mjs";

check(() => {
  const f = honest();
  const seen = [];
  for (const t of temps()) {
    const log = join(tmp(), "log");
    const r = f.cli({ ...t.extra, RC_LOG: log }, "probe", "s1", "--setup", setupFails());
    if (r.code === null) fail(`onus probe with ${t.name} did not end`);
    seen.push(namesRealCopy(r, log, `onus probe --setup, with ${t.name}`));
  }
  return `onus probe --setup names its copy of the head by the path pwd gives there, with the machine's temp folder and with a linked TMPDIR ("${seen[0]}")`;
});
