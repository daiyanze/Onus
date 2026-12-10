// level: surface
// `onus ci --setup` with a setup that fails names the copy of the plan commit by the path
// that `pwd` gives in that copy (its real path, not a path through a link). A fixture repository
// in a temp folder; run with the machine's temp folder and with TMPDIR set to a symbolic link.
import { join } from "node:path";
import { check, fail, honest, namesRealCopy, setupFails, temps, tmp } from "./lib.mjs";

check(() => {
  const f = honest();
  const seen = [];
  for (const t of temps()) {
    const log = join(tmp(), "log");
    const r = f.cli({ ...t.extra, RC_LOG: log }, "ci", "--base", "main", "--setup", setupFails());
    if (r.code !== 1) fail(`onus ci with a setup that exits 3, with ${t.name}: wanted exit 1, got ${r.code} ("${r.last}")`);
    seen.push(namesRealCopy(r, log, `onus ci --setup, with ${t.name}`));
  }
  return `onus ci --setup names the copy of the plan commit by the path pwd gives there, with the machine's temp folder and with a linked TMPDIR ("${seen[0]}")`;
});
