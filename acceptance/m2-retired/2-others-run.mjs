// level: surface
// A check that is not on a line `- acceptance/<sprint>/<file>:` of acceptance/RETIRED.md runs as before. In the
// fixture, the later commit breaks both locked checks of s1. RETIRED.md retires acceptance/s1/2-keep.sh, and names
// acceptance/s1/1-hello.sh only in prose, in a line with no colon after the path, and as the same file of another
// sprint (`- acceptance/s9/1-hello.sh:`). `onus ci --base main` runs 1-hello.sh, fails s1 with a FAIL line for it and
// no line that says it is retired; 2-keep.sh does not run and has a line that says it is retired. With RETIRED.md
// taken out again, both run and both fail, as before.
import { ONE, TWO, check, fail, failLines, repo, retiredLines } from "./lib.mjs";

const out = (r) => `exit ${r.code}: ${r.short}`;

check(() => {
  const f = repo({ breakBoth: true });
  f.retire([
    "# Retired checks", "",
    `The CI step skips ${ONE} only when it is on a line of its own (this sentence is not such a line).`, "",
    `- ${TWO}: it held for its own PR alone (owner, 2026-12-09).`,
    `- acceptance/s9/1-hello.sh: the same file name in another sprint.`,
    `- ${ONE} is not retired: no colon after the path.`, "",
  ].join("\n"));
  const r = f.ci();
  const ran = f.ran();
  if (!ran.includes("1-hello")) fail(`onus ci did not run ${ONE}, which is on no line "- ${ONE}:"; ${out(r)}`);
  if (!failLines(r, ONE).length || r.code === 0 || !/^ci: s1: fail/m.test(r.out)) fail(`${ONE} fails and is not retired: onus ci must fail s1 with a FAIL line for it; ${out(r)}`);
  if (retiredLines(r, ONE).length) fail(`onus ci says ${ONE} is retired: ${retiredLines(r, ONE).join(" | ")}`);
  if (ran.includes("2-keep") || failLines(r, TWO).length) fail(`${TWO} is retired, but onus ci ran it or gives a FAIL line for it; ${out(r)}`);
  if (!retiredLines(r, TWO).length) fail(`onus ci prints no line that names ${TWO} and says it is retired; ${out(r)}`);
  f.retire(null);
  const again = f.ci();
  const both = f.ran();
  if (!both.includes("1-hello") || !both.includes("2-keep") || !failLines(again, ONE).length || !failLines(again, TWO).length || again.code === 0) fail(`with RETIRED.md taken out, onus ci must run and fail both checks, as before; ran ${both.join(", ") || "none"}; ${out(again)}`);
  return `onus ci: ${ONE} (in prose, with no colon, and as s9's file in RETIRED.md) runs and fails s1; ${TWO} skipped as retired; with no RETIRED.md both run and fail`;
});
