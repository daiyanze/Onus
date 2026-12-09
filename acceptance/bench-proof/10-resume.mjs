// level: surface
// Step 5, resume. `--stage smoke --yes` (no --model) runs 9 trials, all
// with one model. Then the run is made to have stopped part way: three
// result files are removed, and one result gets another bench hash. The
// same command again runs only the 4 trials that have no result of the
// current bench hash, and leaves the 5 other results as they were. A third
// time it runs no trial.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check, fail, proof, proofNames, results, trialCalls, why, world } from "./lib.mjs";

const armOf = (j) => j.method?.arm ?? j.arm;
const cell = (j) => `${j.task?.id}/${armOf(j)}/${j.trial}`;

await check(() => {
  proofNames();
  const w = world();
  const dir = join(w.onus, "bench/results-smoke");
  const first = proof(w, ["--stage", "smoke", "--yes"]);
  const calls = trialCalls(w);
  if (calls.length !== 9) fail(`the first --stage smoke --yes runs ${calls.length} trials, not 9 (exit ${first.status}): ${why(first)}`);
  const models = new Set(calls.map((c) => (c.argv.includes("--model") ? c.argv[c.argv.indexOf("--model") + 1] : "(none)")));
  if (models.size !== 1 || models.has("(none)")) fail(`without --model the trials do not run with one named model: ${[...models].join(", ")}`);
  const res = results(dir).sort((a, b) => cell(a).localeCompare(cell(b)));
  if (res.length !== 9) fail(`the first run left ${res.length} results, not 9`);
  const hash = res[0].bench;

  const gone = res.slice(0, 3);
  for (const j of gone) for (const ext of [".json", ".diff", ".grader.txt"]) rmSync(j.file.replace(/\.json$/, ext), { force: true });
  const old = res[3];
  writeFileSync(old.file, readFileSync(old.file, "utf8").replace(`"bench": "${hash}"`, '"bench": "000000000000"'));
  const kept = res.slice(4).map((j) => [j.file, readFileSync(j.file, "utf8")]);
  const missing = [...gone, old].map(cell).sort();

  const second = proof(w, ["--stage", "smoke", "--yes"]);
  const ran = trialCalls(w).length - 9;
  if (ran !== 4) fail(`run again after it stopped part way, the command runs ${ran} trials, not the 4 that have no result of bench ${hash} (exit ${second.status}): ${why(second)}`);
  const now = results(dir).filter((j) => j.bench === hash);
  const cells = now.map(cell).sort();
  const all = res.map(cell).sort();
  if (JSON.stringify(cells) !== JSON.stringify(all)) fail(`after the second run the results of bench ${hash} are ${cells.join(", ")}, not one for each of the 9 trials`);
  const changed = kept.filter(([f, text]) => { try { return readFileSync(f, "utf8") !== text; } catch { return true; } });
  if (changed.length) fail(`the second run changed or removed ${changed.length} results that it had: ${changed[0][0]}`);

  const third = proof(w, ["--stage", "smoke", "--yes"]);
  const again = trialCalls(w).length - 13;
  if (again !== 0) fail(`a third run with every result there runs ${again} trials (exit ${third.status})`);
  return `9 trials with one model (${[...models][0]}); after 3 results removed and 1 given another bench hash, the same command runs only those 4 (${missing.join(", ")}) and keeps the 5 others; a third run runs none`;
});
