// level: surface
// Step 4, pilot: `--stage pilot --dry-run` gives 36 trials of A02, A04,
// A08, A10, T2, T3 x none, prompt, onus; `--stage pilot --yes --model <m>`
// runs exactly those 36 trials (2 of each task and arm), graded two times,
// with a timeout of 90 minutes and the model <m>, and writes no result in
// bench/results/ (the formal results) nor in bench/results-smoke/.
import { join } from "node:path";
import { ARMS, PILOT, check, fail, newFormal, proof, proofNames, results, saysCount, trialCalls, why, word, world } from "./lib.mjs";

const MODEL = "fake-model-p3";
const armOf = (j) => j.method?.arm ?? j.arm;

await check(() => {
  proofNames();
  const w = world();
  const dry = proof(w, ["--stage", "pilot", "--dry-run", "--model", MODEL], { input: "y\n" });
  if (dry.status !== 0) fail(`--stage pilot --dry-run ends with exit ${dry.status}: ${why(dry)}`);
  if (!saysCount(dry.stdout, 36)) fail(`the pilot summary does not give 36 trials: ${dry.stdout.trim().split("\n").slice(-6).join(" / ").slice(0, 300)}`);
  const lost = [...PILOT, ...ARMS].filter((x) => !word(x).test(dry.stdout));
  if (lost.length) fail(`the pilot summary does not name ${lost.join(", ")}`);
  if (trialCalls(w).length) fail("--stage pilot --dry-run started trials");

  const r = proof(w, ["--stage", "pilot", "--yes", "--model", MODEL]);
  const n = trialCalls(w).length;
  if (n !== 36) fail(`--stage pilot --yes runs ${n} trials, not 36 (exit ${r.status}): ${why(r)}`);
  const formal = newFormal(w);
  if (formal.length) fail(`the pilot wrote ${formal.length} files in bench/results/, with the formal results: ${formal[0]}`);
  const res = results(w.onus).filter((j) => j.suite === "proof-v1");
  if (res.length !== 36) fail(`the pilot left ${res.length} results of proof-v1 in the repository, not 36`);
  if (res.some((j) => j.file.includes("/bench/results-smoke/"))) fail("the pilot wrote its results in bench/results-smoke/");
  const cells = res.map((j) => `${j.task?.id}/${armOf(j)}/${j.trial}`).sort();
  const want = PILOT.flatMap((t) => ARMS.flatMap((a) => [1, 2].map((k) => `${t}/${a}/${k}`))).sort();
  if (JSON.stringify(cells) !== JSON.stringify(want)) fail(`the pilot trials are not ${PILOT.join(",")} x ${ARMS.join(",")} x 2: ${cells.filter((c) => !want.includes(c)).slice(0, 4).join(", ")} too many, ${want.filter((c) => !cells.includes(c)).slice(0, 4).join(", ")} missing`);
  if (res.some((j) => j.task?.gradedTwice !== true)) fail("a pilot trial is not graded two times");
  const tmo = new Set(res.map((j) => { const c = j.evidence?.replay?.command ?? []; return c[c.indexOf("--timeout-min") + 1]; }));
  if (tmo.size !== 1 || !tmo.has("90")) fail(`the pilot timeout is ${[...tmo].join(", ")} minutes, not 90`);
  if (res.some((j) => j.model !== MODEL)) fail(`a pilot result is not of the model ${MODEL}`);
  const where = [...new Set(res.map((j) => j.file.slice(w.onus.length + 1).split("/").slice(0, 2).join("/")))];
  return `--stage pilot: the summary gives 36 trials; the run is ${PILOT.join(",")} x ${ARMS.join(",")} x 2 = 36 trials, --grade-twice, --timeout-min 90, model ${MODEL}, results in ${where.join(", ")}, none in bench/results/`;
});
