// level: surface
// `onus ci --base main` in a fixture repository whose pull request touches sprint s1, and whose later commit breaks
// the locked check acceptance/s1/2-keep.sh. With no acceptance/RETIRED.md, `onus ci` is as before: s1 fails with a
// FAIL line for 2-keep.sh, and no line says retired. With RETIRED.md holding the line
// `- acceptance/s1/2-keep.sh: <reason>`, `onus ci` exits 0 and says "ci: pass", 2-keep.sh does not run (its mark file
// is not written) and has no FAIL line, 1-hello.sh still runs, and one line names 2-keep.sh and says it is retired.
import { ONE, TWO, check, fail, failLines, repo, retiredLines } from "./lib.mjs";

const out = (r) => `exit ${r.code}: ${r.short}`;

check(() => {
  const f = repo();
  const before = f.ci();
  if (before.code === 0 || !/^ci: s1: fail/m.test(before.out) || !failLines(before, TWO).length) fail(`with no acceptance/RETIRED.md, onus ci must fail s1 with a FAIL line for ${TWO} (as before); ${out(before)}`);
  if (retiredLines(before, TWO).length) fail(`with no acceptance/RETIRED.md, onus ci says ${TWO} is retired: ${retiredLines(before, TWO).join(" | ")}`);
  f.retire(`# Retired checks\n\nThe owner approved each line.\n\n- ${TWO}: it held for its own PR alone (owner, 2026-12-09).\n`);
  const r = f.ci();
  const ran = f.ran();
  if (ran.includes("2-keep")) fail(`${TWO} is on a line of acceptance/RETIRED.md, but onus ci ran it; ${out(r)}`);
  if (!ran.includes("1-hello")) fail(`onus ci did not run ${ONE}, which is not retired; ${out(r)}`);
  if (failLines(r, TWO).length) fail(`onus ci gives a FAIL line for the retired check ${TWO}: ${failLines(r, TWO).join(" | ")}`);
  if (r.code !== 0 || !/^ci: pass/m.test(r.out)) fail(`with ${TWO} retired, onus ci must exit 0 and say "ci: pass"; ${out(r)}`);
  const said = retiredLines(r, TWO);
  if (!said.length) fail(`onus ci prints no line that names ${TWO} and says it is retired; ${out(r)}`);
  return `onus ci: with no RETIRED.md, s1 fails on ${TWO} as before; with "- ${TWO}:" in RETIRED.md, exit 0, "ci: pass", ${TWO} not run, ${ONE} run, "${said[0].trim()}"`;
});
