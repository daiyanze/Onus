// level: structure
// Structure: scripts/onus.mjs has at most 360 lines. The words of the levels (the string "surface", "test" and
// "structure", as one list or as single strings) are in scripts/onus-more.mjs or scripts/onus-probe.mjs, and the
// string "structure" is not in scripts/onus.mjs: the code of the levels is beside the core, not in it.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail } from "./lib.mjs";

check(() => {
  const read = (f) => (existsSync(join(ROOT, "scripts", f)) ? readFileSync(join(ROOT, "scripts", f), "utf8") : "");
  const core = read("onus.mjs");
  const n = core.trimEnd().split("\n").length;
  if (n > 360) fail(`scripts/onus.mjs has ${n} lines; at most 360`);
  const lit = (w) => new RegExp(`["'\`]${w}["'\`]|\\b${w}\\|`, "");
  const beside = { "onus-more.mjs": read("onus-more.mjs"), "onus-probe.mjs": read("onus-probe.mjs") };
  const home = Object.keys(beside).find((f) => ["surface", "test", "structure"].every((w) => lit(w).test(beside[f])) || /surface\|test\|structure/.test(beside[f]));
  if (!home) fail('the three levels ("surface", "test", "structure") are not in scripts/onus-more.mjs or scripts/onus-probe.mjs');
  if (lit("structure").test(core) || /surface\|test\|structure/.test(core)) fail('scripts/onus.mjs holds the levels; that code goes in onus-more.mjs or onus-probe.mjs');
  return `scripts/onus.mjs has ${n} lines (at most 360), and the levels are in scripts/${home}, not in scripts/onus.mjs`;
});
