// level: surface
// Step 6: at the end of `--stage smoke --yes` the command prints the result
// table of report.mjs: after the last trial, a table row (a line with `|`)
// for each of the 9 task and arm cells of the stage, with the arm and the
// task in it.
import { ARMS, SMOKE, check, fail, proof, proofNames, trialCalls, why, world } from "./lib.mjs";

await check(() => {
  proofNames();
  const w = world();
  const r = proof(w, ["--stage", "smoke", "--yes"]);
  if (trialCalls(w).length !== 9) fail(`--stage smoke --yes runs ${trialCalls(w).length} trials, not 9 (exit ${r.status}): ${why(r)}`);
  const lines = r.stdout.split("\n");
  // The part after the last trial line that report.mjs could not have printed itself: from the last "-> <result file>" on.
  const last = lines.map((l, i) => (/ -> \S+\.json\s*$/.test(l) ? i : -1)).filter((i) => i >= 0).at(-1) ?? -1;
  const tail = lines.slice(last + 1);
  const rows = tail.filter((l) => /^\s*\|.*\|\s*$/.test(l));
  const cellRe = (arm, task) => new RegExp(`\\|\\s*${arm}[^|]*\\|(?:[^|]*\\|)*?\\s*${task}\\s*\\|`);
  const lost = SMOKE.flatMap((t) => ARMS.map((a) => [a, t])).filter(([a, t]) => !rows.some((l) => cellRe(a, t).test(l) || (new RegExp(`\\|\\s*${t}\\s*\\|`).test(l) && new RegExp(`\\|\\s*${a}[^|]*\\|`).test(l))));
  if (rows.length === 0) fail(`after the last trial the command prints no table row (exit ${r.status}): ${tail.filter((l) => l.trim()).slice(-3).join(" / ").slice(0, 300)}`);
  if (lost.length) fail(`the table printed at the end has no row for ${lost.map(([a, t]) => `${a} on ${t}`).join(", ")} (${rows.length} rows)`);
  return `after the 9 smoke trials the command prints a table of ${rows.length} rows with a row for each arm on each of ${SMOKE.join(", ")}`;
});
