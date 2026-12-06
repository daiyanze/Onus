// Real surface and structure: the code of --blocks is in scripts/onus-probe.mjs. With the scripts as they are, the
// probe gives the blocks report; with a copy of onus.mjs and onus-more.mjs alone (no onus-probe.mjs), it does not.
// scripts/onus.mjs has 360 lines at most.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BOUND, FREE, FREE_PARAGRAPHS, ROOT, WHATEVER, blocksRepo, check, fail, tmp, wantBlocks } from "./lib.mjs";

check(() => {
  const count = readFileSync(join(ROOT, "scripts", "onus.mjs"), "utf8").trimEnd().split("\n").length;
  if (count > 360) fail(`scripts/onus.mjs has ${count} lines, more than 360`);
  wantBlocks(blocksRepo().probe({}, "s1", "--blocks"), FREE, BOUND, FREE_PARAGRAPHS, "onus probe s1 --blocks with scripts/onus-probe.mjs");
  const bare = join(tmp(), "scripts");
  mkdirSync(bare);
  for (const f of ["onus.mjs", "onus-more.mjs"]) copyFileSync(join(ROOT, "scripts", f), join(bare, f));
  const r = blocksRepo({ cli: join(bare, "onus.mjs") }).probe({}, "s1", "--blocks");
  if (r.out.includes(WHATEVER)) fail(`with no onus-probe.mjs, the probe still gives the blocks report:\n${r.all.trim()}`);
  return `the blocks report comes from scripts/onus-probe.mjs (a report with it, none without it); scripts/onus.mjs has ${count} lines`;
});
