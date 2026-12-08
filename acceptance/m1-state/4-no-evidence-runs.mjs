// level: surface
// The evidence file must be there: after two verifies on one state (1 run of the check), evidence/s1.md is removed;
// the next verify on the same state runs the check (2 runs), passes, and writes evidence/s1.md again.
import { rmSync } from "node:fs";
import { check, done, fail, twice } from "./lib.mjs";

check(() => {
  const f = done();
  twice(f);
  rmSync(f.evidencePath);
  const r = f.onus("verify", "s1");
  if (f.seen("passes") !== 2 || r.code !== 0 || !f.evidence()) fail(`with no evidence/s1.md: wanted the check at 2 runs, exit 0, the evidence written; got ${f.seen("passes")} runs, exit ${r.code}, evidence ${f.evidence() ? "there" : "not there"}`);
  return `with the evidence file gone, onus verify on the same state ran the check again (2 runs) and wrote evidence/s1.md`;
});
