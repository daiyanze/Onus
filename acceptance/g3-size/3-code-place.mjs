// Structure, with the real surface: scripts/onus.mjs has at most 360 lines; the size line is in the evidence of
// `onus verify` on a fixture repository (as in check 1); the code that asks git for the size (`--numstat`,
// `--shortstat` or `--stat`) is in scripts/onus-more.mjs or scripts/onus-probe.mjs, and not in scripts/onus.mjs.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail, numbered, repo, sizeLines } from "./lib.mjs";

check(() => {
  const read = (f) => (existsSync(join(ROOT, "scripts", f)) ? readFileSync(join(ROOT, "scripts", f), "utf8") : "");
  const core = read("onus.mjs");
  const n = core.trimEnd().split("\n").length;
  if (n > 360) fail(`scripts/onus.mjs has ${n} lines; at most 360`);
  const f = repo();
  f.put("src/a.txt", numbered(9, "a line"));
  f.put("README.md", numbered(5, "readme line"));
  f.commit("work");
  const v = f.verify();
  if (v.code !== 0 || sizeLines(f.evidence(), { added: 9, removed: 5, files: 2 }).length !== 1) fail(`onus verify gave exit ${v.code} and no size line of 9 added, 5 removed, 2 files`);
  const STAT = /--(num|short)?stat\b/;
  if (!STAT.test(read("onus-more.mjs") + read("onus-probe.mjs"))) fail("no --numstat, --shortstat or --stat in scripts/onus-more.mjs or scripts/onus-probe.mjs");
  if (STAT.test(core)) fail("scripts/onus.mjs asks git for the size; that code goes in onus-more.mjs or onus-probe.mjs");
  return `scripts/onus.mjs has ${n} lines (at most 360), the size line is in the evidence, and git is asked for it in onus-more.mjs or onus-probe.mjs`;
});
