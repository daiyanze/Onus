// level: surface
// onus ci does not run a voided check, at the head or in the copy of the plan commit, and proves again that each
// replacement fails at the plan commit. A fixture repository: check 1 voided with 4-pages.mjs, check 3 voided with
// none, committed, verified, evidence committed. onus ci --base main gives exit 0 and no voided check ran ($VC_LOG).
// A second fixture forges the replacement after the void: the file and its hash in the lock now pass at the plan
// commit too. onus ci gives tamper (exit 2).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { check, checkBody, fail, fixture, repo, sha, tmp } from "./lib.mjs";

function voided(forge) {
  const f = repo();
  const good = checkBody("surface", "pages 25", "4-pages.mjs");
  f.put("acceptance/s1/4-pages.mjs", good);
  f.voids("1-pages.mjs", "26 was the old off-by-one", "4-pages.mjs");
  f.voids("3-colour.mjs", "the request names no colour");
  if (forge) {
    const bad = '// level: surface\nconsole.log("passes anywhere");\n';
    const text = f.lockText();
    if (!text.includes(sha(good))) fail("LOCK.json does not hold the hash of the replacement 4-pages.mjs");
    f.put("acceptance/s1/4-pages.mjs", bad);
    f.put("acceptance/s1/LOCK.json", text.split(sha(good)).join(sha(bad)));
  }
  f.commit("void: s1", "acceptance");
  const v = f.verify();
  if (v.code !== 0) fail(`onus verify s1 after the voids must pass (exit 0), got ${v.code}: ${v.line}`);
  f.commit("evidence: s1", "evidence");
  return f;
}

check(() => {
  const f = voided(false);
  const log = join(tmp(), "log");
  const r = f.run({ VC_LOG: log }, "ci", "--base", "main");
  if (r.code !== 0) fail(`onus ci --base main with two honest voids must pass (exit 0), got ${r.code}: ${r.short}`);
  let ran = "";
  try { ran = readFileSync(log, "utf8"); } catch { /* nothing ran */ }
  if (!ran) fixture("no check of the sprint wrote to $VC_LOG during onus ci");
  for (const file of ["1-pages.mjs", "3-colour.mjs"]) if (ran.includes(file)) fail(`onus ci ran the voided check ${file}: ${ran.split("\n").filter((l) => l.includes(file)).join(" | ")}`);
  const g = voided(true);
  const t = g.run({}, "ci", "--base", "main");
  if (t.code !== 2) fail(`onus ci with a replacement that passes at the plan commit must give tamper (exit 2), got ${t.code}: ${t.short}`);
  return "onus ci runs no voided check, not in the copy of the plan commit either, and a replacement that passes at the plan commit is tamper.";
});
