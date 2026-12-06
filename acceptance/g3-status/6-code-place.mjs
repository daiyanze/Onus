// Structure, with the real surface: scripts/onus.mjs has at most 360 lines; `onus status` works (exit 0, with a
// state line, on the fixture of check 5); the state words "not locked" and "verified" are in scripts/onus-more.mjs
// or scripts/onus-probe.mjs, and not in scripts/onus.mjs.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail, outLines, sprintRepo, statesOf } from "./lib.mjs";

check(() => {
  const read = (f) => (existsSync(join(ROOT, "scripts", f)) ? readFileSync(join(ROOT, "scripts", f), "utf8") : "");
  const core = read("onus.mjs");
  const n = core.trimEnd().split("\n").length;
  if (n > 360) fail(`scripts/onus.mjs has ${n} lines; at most 360`);
  const f = sprintRepo({ old: false, r2: "locked", r3: false, r4: false });
  const r = f.run("status");
  if (r.code !== 0 || !outLines(r).some((l) => statesOf(l).length)) fail(`onus status gave exit ${r.code} and no state line\n${r.all}`);
  const more = read("onus-more.mjs") + read("onus-probe.mjs");
  for (const w of ["not locked", "verified"]) {
    if (!more.includes(w)) fail(`"${w}" is not in scripts/onus-more.mjs or scripts/onus-probe.mjs`);
    if (core.includes(w)) fail(`"${w}" is in scripts/onus.mjs; the code of onus status goes in onus-more.mjs or onus-probe.mjs`);
  }
  return `scripts/onus.mjs has ${n} lines (at most 360), onus status works, and its states are in onus-more.mjs or onus-probe.mjs`;
});
