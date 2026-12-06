// level: structure
// Files: scripts/onus.mjs has 360 lines at most; the code that starts the examiner, the name ONUS_EXAMINER, is in
// scripts/onus-more.mjs or scripts/onus-probe.mjs and not in scripts/onus.mjs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail } from "./lib.mjs";

check(() => {
  const read = (f) => readFileSync(join(ROOT, "scripts", f), "utf8");
  const n = read("onus.mjs").replace(/\n$/, "").split("\n").length;
  if (n > 360) fail(`scripts/onus.mjs has ${n} lines, wanted 360 at most`);
  if (read("onus.mjs").includes("ONUS_EXAMINER")) fail("scripts/onus.mjs names ONUS_EXAMINER; the new code goes in onus-more.mjs or onus-probe.mjs");
  const where = ["onus-more.mjs", "onus-probe.mjs"].filter((f) => read(f).includes("ONUS_EXAMINER"));
  if (!where.length) fail("neither scripts/onus-more.mjs nor scripts/onus-probe.mjs names ONUS_EXAMINER");
  return `the examiner command is in scripts/${where.join(" and scripts/")}, not in scripts/onus.mjs, which has ${n} lines (360 at most)`;
});
