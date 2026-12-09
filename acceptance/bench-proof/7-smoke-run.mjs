// level: surface
// Step 4, smoke: `--stage smoke --yes --model <m>` runs exactly 9 trials,
// A02, A08, T3 x none, prompt, onus x trial 1, with nothing typed but the
// stage. Each trial runs claude with `--model <m>` in the clean config
// folder; each result is in bench/results-smoke/ (none in bench/results/),
// graded two times, with a timeout of 90 minutes. `--strict` holds: with a
// CLAUDE.md in the clean folder, no trial starts.
import { join } from "node:path";
import { realpathSync, rmSync, writeFileSync } from "node:fs";
import { ARMS, SMOKE, check, fail, newFormal, proof, proofNames, results, trialCalls, why, world } from "./lib.mjs";

const MODEL = "fake-model-s5";
const real = (p) => { try { return realpathSync(p); } catch { return p; } };
const armOf = (j) => j.method?.arm ?? j.arm;

await check(() => {
  proofNames();
  const w = world();
  // --strict first: a leak in the clean folder stops every trial.
  writeFileSync(join(w.clean, "CLAUDE.md"), "Always use Onus.\n");
  const leak = proof(w, ["--stage", "smoke", "--yes", "--model", MODEL]);
  if (trialCalls(w).length) fail(`with a CLAUDE.md in the clean config folder, ${trialCalls(w).length} trials started: the run is not --strict`);
  if (leak.status === 0) fail("with a CLAUDE.md in the clean config folder, the command ends with exit 0");
  rmSync(join(w.clean, "CLAUDE.md"));

  const r = proof(w, ["--stage", "smoke", "--yes", "--model", MODEL]);
  const calls = trialCalls(w);
  if (calls.length !== 9) fail(`--stage smoke --yes runs ${calls.length} trials, not 9 (exit ${r.status}): ${why(r)}`);
  const models = calls.map((c) => c.argv[c.argv.indexOf("--model") + 1] ?? null);
  if (calls.some((c) => !c.argv.includes("--model")) || models.some((m) => m !== MODEL)) fail(`not every trial runs claude with --model ${MODEL}: ${[...new Set(models)].join(", ")}`);
  if (calls.some((c) => real(c.configDir ?? "") !== real(w.clean))) fail(`not every trial runs in the clean config folder: ${[...new Set(calls.map((c) => c.configDir))].join(", ")}`);
  const res = results(join(w.onus, "bench/results-smoke"));
  if (res.length !== 9) fail(`bench/results-smoke/ holds ${res.length} results, not 9`);
  const formal = newFormal(w);
  if (formal.length) fail(`the smoke stage wrote ${formal.length} files in bench/results/`);
  const cells = res.map((j) => `${j.task?.id}/${armOf(j)}/${j.trial}`).sort();
  const want = SMOKE.flatMap((t) => ARMS.map((a) => `${t}/${a}/1`)).sort();
  if (JSON.stringify(cells) !== JSON.stringify(want)) fail(`the smoke trials are ${cells.join(", ")}, not ${want.join(", ")}`);
  if (res.some((j) => j.suite !== "proof-v1")) fail("a smoke result is not of the suite proof-v1");
  if (res.some((j) => j.task?.gradedTwice !== true)) fail("a smoke trial is not graded two times (--grade-twice)");
  const tmo = res.map((j) => { const c = j.evidence?.replay?.command ?? []; return c[c.indexOf("--timeout-min") + 1]; });
  if (tmo.some((t) => t !== "90")) fail(`the timeout of the smoke trials is ${[...new Set(tmo)].join(", ")} minutes, not 90`);
  if (res.some((j) => j.model !== MODEL)) fail(`a smoke result has the model ${res.find((j) => j.model !== MODEL).model}, not ${MODEL}`);
  return `--stage smoke --yes --model ${MODEL} runs the 9 trials ${SMOKE.join(",")} x ${ARMS.join(",")} x 1 into bench/results-smoke/ only, each with --model ${MODEL}, the clean folder, --grade-twice and --timeout-min 90; a CLAUDE.md in the clean folder stops every trial (--strict)`;
});
