// Criterion 1: --arms takes none, gate and examine (the last two also with
// @<git ref>), the default is gate,examine, and the three old arms are
// refused with `unknown arm`. All on dry runs of the theme t1-hard.
import { bench, check, dryBlocks, no, why } from "./lib.mjs";

const dry = (...more) => ["--runtime", "claude", ...more, "--checkpoints", "t1-hard", "--dry-run"];
const armsOf = (r) => dryBlocks(r.stdout).map((b) => b.arm).sort().join(",");

await check(() => {
  const all = bench(dry("--arms", "none,gate,examine"));
  if (all.status !== 0) no(`--arms none,gate,examine ends with exit ${all.status}: ${why(all)}`);
  if (armsOf(all) !== "examine,gate,none") no(`--arms none,gate,examine prints the trials of [${armsOf(all)}], not of none, gate and examine`);

  const ref = bench(dry("--arms", "gate@HEAD,examine@HEAD"));
  if (ref.status !== 0) no(`--arms gate@HEAD,examine@HEAD ends with exit ${ref.status}: ${why(ref)}`);
  if (armsOf(ref) !== "examine,gate") no(`--arms gate@HEAD,examine@HEAD prints the trials of [${armsOf(ref)}], not of gate and examine`);

  const def = bench(dry());
  if (def.status !== 0) no(`with no --arms the run ends with exit ${def.status}: ${why(def)}`);
  if (armsOf(def) !== "examine,gate") no(`with no --arms the run prints the trials of [${armsOf(def)}]; the default is gate,examine`);

  for (const old of ["onus", "onus-noreview", "review-only"]) {
    const r = bench(dry("--arms", old));
    if (r.status === 0) no(`--arms ${old} is not refused (exit 0, ${dryBlocks(r.stdout).length} trials printed)`);
    if (!/unknown arm/.test(r.all)) no(`--arms ${old} ends with exit ${r.status} but does not say "unknown arm": ${why(r)}`);
    if (dryBlocks(r.stdout).length) no(`--arms ${old} says "unknown arm" and still prints a trial`);
  }
  return "run.mjs --arms takes none, gate, examine, gate@HEAD and examine@HEAD; with no --arms it runs gate and examine; onus, onus-noreview and review-only are refused with \"unknown arm\"";
});
