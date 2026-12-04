// Criterion 2: the evidence of a sprint locked with --symptom holds the
// symptom above the results: before the first of the headings
// "## Not passed", "## Passed", "## Project tests". Seen twice: when the
// check still fails, and when the fix is in and verify passes.
import { SYMPTOM, TOTAL, broken, check, fail, repo, shown } from "./lib.mjs";

const HEADINGS = ["## Not passed", "## Passed", "## Project tests"];
/** The evidence above the results, or null when the file or the heading is not there. */
function above(f, heading) {
  const text = f.read("evidence/s1.md");
  if (text === null) return null;
  const all = text.split("\n");
  const first = all.findIndex((l) => HEADINGS.some((h) => l.startsWith(h)));
  return first >= 0 && all[first].startsWith(heading) ? all.slice(0, first).join("\n") : null;
}

/** Lock, plan commit, verify (fail), fix, verify (pass). Returns the evidence above the results, both times. */
function sprint(lockArgs, stop) {
  const f = repo();
  f.sprint("s1", { "1-total.sh": TOTAL });
  const l = f.onus("lock", "s1", ...lockArgs);
  if (l.code !== 0) stop(`onus lock s1 ${lockArgs.join(" ")}: wanted exit 0, got ${shown(l)}`);
  f.commit("plan: s1", "acceptance");
  const before = f.onus("verify", "s1");
  const failing = above(f, "## Not passed");
  if (before.code !== 1 || failing === null) stop(`verify before the fix: wanted exit 1 and evidence/s1.md with "## Not passed" as its first results heading, got ${shown(before)}`);
  f.put("total.txt", "42\n");
  f.commit("fix the sum", "total.txt");
  const after = f.onus("verify", "s1");
  const passing = above(f, "## Passed");
  if (after.code !== 0 || passing === null) stop(`verify after the fix: wanted exit 0 and evidence/s1.md with "## Passed" as its first results heading, got ${shown(after)}`);
  return { failing, passing };
}

check(() => {
  // Held before the work: a sprint with no symptom verifies, and nothing above its results holds the text.
  const plain = sprint([], broken);
  if (plain.failing.includes(SYMPTOM) || plain.passing.includes(SYMPTOM)) broken(`the evidence of a sprint locked with no --symptom holds "${SYMPTOM}" above the results`);

  // New: the same sprint, locked with the symptom.
  const s = sprint(["--symptom", SYMPTOM], fail);
  if (!s.failing.includes(SYMPTOM)) fail(`the evidence of the failing sprint holds "${SYMPTOM}" above "## Not passed": it does not. Above the results:\n${s.failing}`);
  if (!s.passing.includes(SYMPTOM)) fail(`the evidence of the passing sprint holds "${SYMPTOM}" above "## Passed": it does not. Above the results:\n${s.passing}`);
  return `evidence/s1.md of a sprint locked with --symptom "${SYMPTOM}" holds the symptom above the results, when the check fails (above "## Not passed") and when verify passes (above "## Passed")`;
});
