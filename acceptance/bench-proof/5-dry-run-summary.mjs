// level: surface
// Step 3 and `--dry-run`: `--stage smoke --dry-run --model <m>` prints a
// summary with the count of trials (9), the tasks (A02, A08, T3), the arms
// (none, prompt, onus), the model <m> and an estimate of the time, and
// starts no trial and writes no result, even when `y` is typed.
import { join } from "node:path";
import { ARMS, SMOKE, check, fail, jsonFiles, newFormal, proof, proofNames, saysCount, saysTime, trialCalls, why, word, world } from "./lib.mjs";

const MODEL = "fake-model-q7";

await check(() => {
  proofNames();
  const w = world();
  const r = proof(w, ["--stage", "smoke", "--dry-run", "--model", MODEL], { input: "y\n" });
  if (r.status !== 0) fail(`--stage smoke --dry-run ends with exit ${r.status}: ${why(r)}`);
  if (trialCalls(w).length) fail(`--dry-run started ${trialCalls(w).length} trials`);
  const made = [...jsonFiles(join(w.onus, "bench/results-smoke")), ...newFormal(w)];
  if (made.length) fail(`--dry-run wrote ${made.length} result files`);
  const out = r.stdout;
  if (!saysCount(out, 9)) fail(`the summary does not give the count of trials, 9: ${out.trim().split("\n").slice(-8).join(" / ").slice(0, 300)}`);
  const lost = [...SMOKE, ...ARMS, MODEL].filter((x) => !word(x).test(out));
  if (lost.length) fail(`the summary does not name ${lost.join(", ")}`);
  if (!saysTime(out)) fail(`the summary gives no estimate of the time: ${out.trim().split("\n").slice(-8).join(" / ").slice(0, 300)}`);
  return `--stage smoke --dry-run (exit 0) prints 9 trials, ${SMOKE.join(" ")}, ${ARMS.join(" ")}, the model ${MODEL} and a time, and starts no trial even with y typed`;
});
