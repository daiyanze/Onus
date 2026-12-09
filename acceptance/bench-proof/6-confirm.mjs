// level: surface
// Step 3, the question: without `--dry-run`, the command asks
// `continue? [y/N]` and starts no trial when the answer is `n`, empty, or
// no answer at all (stdin closed). With `y` the trials start. `--yes` skips
// the question: with stdin closed the trials start.
import { join } from "node:path";
import { QUESTION, check, fail, jsonFiles, proof, proofNames, trialCalls, why, world } from "./lib.mjs";

await check(() => {
  proofNames();
  const w = world();
  const said = [];
  for (const [what, input] of [["n", "n\n"], ["an empty line", "\n"], ["no answer (stdin closed)", ""]]) {
    const r = proof(w, ["--stage", "smoke"], { input });
    if (!QUESTION.test(r.all)) fail(`without --dry-run and --yes, the command does not ask continue? [y/N] (answer ${what}, exit ${r.status}): ${why(r)}`);
    if (trialCalls(w).length) fail(`with the answer ${what}, ${trialCalls(w).length} trials started`);
    if (jsonFiles(join(w.onus, "bench/results-smoke")).length) fail(`with the answer ${what}, result files were written`);
    said.push(`${what}: exit ${r.status}`);
  }
  const y = proof(w, ["--stage", "smoke"], { input: "y\n" });
  const ny = trialCalls(w).length;
  if (ny === 0) fail(`with the answer y, no trial started (exit ${y.status}): ${why(y)}`);

  const w2 = world({ name: "w2" });
  const yes = proof(w2, ["--stage", "smoke", "--yes"], { input: "" });
  const n2 = trialCalls(w2).length;
  if (n2 === 0) fail(`with --yes and stdin closed, no trial started (exit ${yes.status}): ${why(yes)}`);
  return `continue? [y/N] is asked, and no trial starts on ${said.join(", ")}; y starts ${ny} trials; --yes with stdin closed starts ${n2}`;
});
