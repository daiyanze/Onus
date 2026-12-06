// level: structure
// Structure, with the real surface: scripts/onus.mjs has at most 360 lines; scripts/onus-more.mjs or
// scripts/onus-probe.mjs holds the three level names as strings ("surface", "test", "structure") and the words
// "stated by the author"; `onus lock` refuses a check with no level (as in check 1). Not built: no file
// .onus/surface.md in the repository, and `onus surface` is not a command (it gives the usage line, exit 1).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail, LOCK, repo, shCheck } from "./lib.mjs";

check(() => {
  const read = (f) => (existsSync(join(ROOT, "scripts", f)) ? readFileSync(join(ROOT, "scripts", f), "utf8") : "");
  const n = read("onus.mjs").trimEnd().split("\n").length;
  if (n > 360) fail(`scripts/onus.mjs has ${n} lines; at most 360`);
  const f = repo();
  f.put("acceptance/s1/1-hello.sh", shCheck("hello"));
  const r = f.onus("lock", "s1");
  if (r.code === 0 || f.has(LOCK)) fail("onus lock s1 locked a check with no level");
  const more = read("onus-more.mjs") + read("onus-probe.mjs");
  const missing = ["surface", "test", "structure"].filter((w) => !new RegExp(`["'\`]${w}["'\`]`).test(more));
  if (missing.length) fail(`scripts/onus-more.mjs and scripts/onus-probe.mjs have no string ${missing.map((w) => `"${w}"`).join(", ")}`);
  if (!/stated by the author/.test(more)) fail(`scripts/onus-more.mjs and scripts/onus-probe.mjs have no "stated by the author"`);
  if (existsSync(join(ROOT, ".onus/surface.md"))) fail(".onus/surface.md is in the repository; it is not built");
  const s = f.onus("surface");
  if (s.code !== 1 || !/usage/.test(s.all)) fail(`onus surface gave exit ${s.code} (${s.all.slice(0, 120)}); it is not built, so it gives the usage line, exit 1`);
  return `scripts/onus.mjs has ${n} lines (at most 360), the level code is in onus-more.mjs or onus-probe.mjs, and .onus/surface.md and onus surface are not built`;
});
