// level: surface
// Real surface: the evidence of `onus verify` on a fixture repository whose lock has six checks: three state
// `surface`, two `test`, one `structure`. Next to the result line (the result line or the three lines after it), the
// evidence gives 3 for surface, 2 for test, 1 for structure, and the words "stated by the author". It does not say
// that no level is stated.
import { LEVELS, NO_LEVEL, check, fail, fixture, givesCount, nearResult, worked } from "./lib.mjs";

check(() => {
  const f = worked({
    "1-a.sh": ["alpha", "surface"], "2-b.sh": ["bravo", "surface"], "3-c.sh": ["charlie", "surface"],
    "4-d.sh": ["delta", "test"], "5-e.sh": ["echo", "test"], "6-f.sh": ["foxtrot", "structure"],
  });
  const v = f.verify();
  if (v.code !== 0 || !v.evidence) fixture(`onus verify of six passing checks gave exit ${v.code}: ${v.last}`);
  const near = nearResult(v.evidence);
  if (!near.length) fixture("the evidence has no result line");
  const want = { surface: 3, test: 2, structure: 1 };
  const missing = LEVELS.filter((w) => !near.some((l) => givesCount(l, w, want[w])));
  if (missing.length) fail(`next to the result line, the evidence does not give the count of ${missing.map((w) => `${w} (${want[w]})`).join(", ")}. Lines: ${near.join(" / ")}`);
  if (!near.some((l) => /stated by the author/i.test(l))) fail(`next to the result line, the evidence does not say "stated by the author". Lines: ${near.join(" / ")}`);
  const no = v.evidence.split("\n").find((l) => NO_LEVEL.test(l));
  if (no) fail(`the evidence of a lock whose checks state levels says that no level is stated: ${no}`);
  return `next to the result line, the evidence gives the count of each level, stated by the author: ${near.filter((l) => /stated by the author/i.test(l) || LEVELS.some((w) => givesCount(l, w, want[w]))).join(" / ")}`;
});
