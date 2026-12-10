// level: surface
// onus verify does not run a voided check and does not count it; it runs the replacement. A fixture repository:
// check 1 voided with the replacement 4-pages.mjs, check 3 voided with none, committed. onus verify gives exit 0,
// "2 of 2 checks pass", no voided check ran ($VC_LOG names only 2-hello.mjs and 4-pages.mjs), and the evidence has a
// part "Voided checks" with one line for each void: the file, the replacement or "no check replaces it", the reason.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { check, checkBody, fail, part, repo, tmp } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/4-pages.mjs", checkBody("surface", "pages 25", "4-pages.mjs"));
  const r1 = "26 was the old off-by-one", r3 = "the request names no colour";
  f.voids("1-pages.mjs", r1, "4-pages.mjs");
  f.voids("3-colour.mjs", r3);
  f.commit("void: s1", "acceptance");
  const log = join(tmp(), "log");
  const v = f.verify({ VC_LOG: log });
  if (v.code !== 0) fail(`onus verify s1 after the voids must pass (exit 0), got ${v.code}: ${v.line}`);
  if (!/\b2 of 2 checks pass\b/.test(v.line)) fail(`onus verify s1 must count the 2 checks that are not voided: "${v.line}"`);
  let ran = "";
  try { ran = readFileSync(log, "utf8"); } catch { /* nothing ran */ }
  for (const voided of ["1-pages.mjs", "3-colour.mjs"]) if (ran.includes(voided)) fail(`onus verify ran the voided check ${voided}`);
  if (!ran.includes("4-pages.mjs")) fail("onus verify did not run the replacement 4-pages.mjs");
  const text = f.read("evidence/s1.md") ?? fail("onus verify wrote no evidence/s1.md");
  const voided = part(text, "Voided checks") ?? fail('evidence/s1.md has no part "Voided checks"');
  const one = voided.find((l) => l.includes("1-pages.mjs"));
  if (!one || !one.includes("4-pages.mjs") || !one.includes(r1)) fail(`"Voided checks" has no line with 1-pages.mjs, 4-pages.mjs and its reason: ${voided.join(" | ")}`);
  const three = voided.find((l) => l.includes("3-colour.mjs"));
  if (!three || !three.includes("no check replaces it") || !three.includes(r3)) fail(`"Voided checks" has no line with 3-colour.mjs, "no check replaces it" and its reason: ${voided.join(" | ")}`);
  if (/^###.*\b(1-pages|3-colour)\.mjs/m.test(text)) fail("the evidence shows a voided check as a check that ran");
  return "onus verify skips and does not count a voided check, runs its replacement, and the evidence lists each void with its replacement and reason.";
});
