// Criterion 1: a sprint locked with `--removes old/` passes `onus verify`
// after old/test/a.test.sh is deleted, and the evidence names `old/` above
// the results.
// Criterion 3 holds today, so it has no check of its own: it is the first
// step here, and it must stay true (a sprint locked with no --removes gives
// tamper for the same delete).
import { IN, TAMPER, check, fail, held, repo, want } from "./lib.mjs";

check(() => {
  const plain = repo();
  held(plain.verify(), 0, "no --removes, nothing deleted");
  plain.remove(IN);
  held(plain.verify(), TAMPER, `no --removes, ${IN} deleted`);

  const r = repo("--removes", "old/");
  r.remove(IN);
  want(r.verify(), 0, `locked with --removes old/, ${IN} deleted`);

  const text = r.evidence();
  const at = text.search(/^## (Not passed|Passed|Project tests)/m);
  if (at < 0) fail("evidence/s1.md has no results heading (## Not passed, ## Passed, ## Project tests)");
  // `old/` or `old` as a path of its own, not as the start of a longer path.
  if (!/(?<![\w\/.-])old\/?(?![\w\/-])/.test(text.slice(0, at))) fail("the evidence does not name old/ above the results");
  return `locked with --removes old/: verify passes after ${IN} is deleted, and the evidence names old/ above the results; with no --removes the same delete is tamper`;
});
