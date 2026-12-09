// level: surface
// Step 4, full: all tasks of the suite proof-v1 x none, prompt, onus x 4
// trials. The fake suite has 8 tasks (A02, A04, A05, A08, A10, T1, T2,
// T3), so the summary of `--stage full --dry-run` gives 96 trials and
// names each task, and `--stage full --yes` runs exactly 96 trials, 4 of
// each task and arm, graded two times, with a timeout of 90 minutes.
import { ARMS, SUITE_TASKS, check, fail, proof, proofNames, results, saysCount, trialCalls, why, word, world } from "./lib.mjs";

const armOf = (j) => j.method?.arm ?? j.arm;
const N = SUITE_TASKS.length * ARMS.length * 4;

await check(() => {
  proofNames();
  const w = world();
  const dry = proof(w, ["--stage", "full", "--dry-run"], { input: "y\n" });
  if (dry.status !== 0) fail(`--stage full --dry-run ends with exit ${dry.status} on a suite of ${SUITE_TASKS.length} tasks: ${why(dry)}`);
  if (!saysCount(dry.stdout, N)) fail(`the full summary does not give ${N} trials (${SUITE_TASKS.length} tasks x 3 arms x 4): ${dry.stdout.trim().split("\n").slice(-6).join(" / ").slice(0, 300)}`);
  const lost = [...SUITE_TASKS, ...ARMS].filter((x) => !word(x).test(dry.stdout));
  if (lost.length) fail(`the full summary does not name ${lost.join(", ")}`);
  if (trialCalls(w).length) fail("--stage full --dry-run started trials");

  const r = proof(w, ["--stage", "full", "--yes"], { timeout: 110_000 });
  const n = trialCalls(w).length;
  if (n !== N) fail(`--stage full --yes runs ${n} trials, not ${N} (exit ${r.status}): ${why(r)}`);
  const res = results(w.onus).filter((j) => j.suite === "proof-v1");
  const cells = res.map((j) => `${j.task?.id}/${armOf(j)}/${j.trial}`).sort();
  const want = SUITE_TASKS.flatMap((t) => ARMS.flatMap((a) => [1, 2, 3, 4].map((k) => `${t}/${a}/${k}`))).sort();
  if (JSON.stringify(cells) !== JSON.stringify(want)) fail(`the full trials are not every task x ${ARMS.join(",")} x 4: ${want.filter((c) => !cells.includes(c)).slice(0, 4).join(", ")} missing, ${cells.filter((c) => !want.includes(c)).slice(0, 4).join(", ")} too many`);
  if (res.some((j) => j.task?.gradedTwice !== true)) fail("a full trial is not graded two times");
  const tmo = new Set(res.map((j) => { const c = j.evidence?.replay?.command ?? []; return c[c.indexOf("--timeout-min") + 1]; }));
  if (tmo.size !== 1 || !tmo.has("90")) fail(`the full timeout is ${[...tmo].join(", ")} minutes, not 90`);
  if (new Set(res.map((j) => j.model)).size !== 1) fail("the full trials do not share one model");
  return `--stage full takes every task of the suite: summary ${N} trials naming the ${SUITE_TASKS.length} tasks; the run is ${SUITE_TASKS.length} x 3 arms x 4 = ${N} trials, --grade-twice, --timeout-min 90, one model`;
});
