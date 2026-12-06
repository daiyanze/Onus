// Real surface and structure: the code of these steps is in scripts/onus-probe.mjs. With the scripts as they are, the
// weakened work is tamper; with a copy of onus.mjs and onus-more.mjs alone (no onus-probe.mjs), ci does not do the
// steps and passes. scripts/onus.mjs has 360 lines at most.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail, linesWith, tmp, wantCi, weakened } from "./lib.mjs";

check(() => {
  const count = readFileSync(join(ROOT, "scripts", "onus.mjs"), "utf8").trimEnd().split("\n").length;
  if (count > 360) fail(`scripts/onus.mjs has ${count} lines, more than 360`);
  const full = weakened().ci();
  wantCi(full, 2, "tamper", "onus ci with scripts/onus-probe.mjs");
  const bare = join(tmp(), "scripts");
  mkdirSync(bare);
  for (const f of ["onus.mjs", "onus-more.mjs"]) copyFileSync(join(ROOT, "scripts", f), join(bare, f));
  const r = weakened({ cli: join(bare, "onus.mjs") }).ci();
  wantCi(r, 0, "pass", "onus ci with onus.mjs and onus-more.mjs alone");
  if (linesWith(r, "lib.test.mjs").length) fail(`with no onus-probe.mjs, ci still names the test file: ${linesWith(r, "lib.test.mjs").join(" | ")}`);
  return `the steps come from scripts/onus-probe.mjs (tamper with it, pass without it); scripts/onus.mjs has ${count} lines`;
});
