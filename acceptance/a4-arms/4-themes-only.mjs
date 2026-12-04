// Criterion 4: gate on a theme with no acceptance/ folder (t0) is refused
// with a message that names the theme and `acceptance/`; gate (and examine)
// on a checkpoint that is not a theme (cp1) is refused. On dry runs.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { bench, check, dryBlocks, fixture, no, root, why } from "./lib.mjs";

const dry = (arm, cp) => bench(["--runtime", "claude", "--arms", arm, "--checkpoints", cp, "--dry-run"]);

await check(() => {
  if (existsSync(join(root, "bench/themes/t0/acceptance"))) fixture("bench/themes/t0/ has an acceptance/ folder; t0 is the theme with none");
  const t0 = dry("gate", "t0");
  if (t0.status === 0) no(`--arms gate --checkpoints t0 is not refused (exit 0, ${dryBlocks(t0.stdout).length} trials printed)`);
  if (/unknown arm/.test(t0.all)) no(`--arms gate --checkpoints t0: the arm gate is not known: ${why(t0)}`);
  if (!/\bt0\b/.test(t0.all) || !/acceptance\//.test(t0.all)) no(`--arms gate --checkpoints t0 ends with exit ${t0.status}, but the message does not name t0 and acceptance/: ${why(t0)}`);
  if (dryBlocks(t0.stdout).length) no("--arms gate --checkpoints t0 still prints a trial");

  for (const arm of ["gate", "examine"]) {
    const cp = dry(arm, "cp1");
    if (cp.status === 0) no(`--arms ${arm} --checkpoints cp1 is not refused (exit 0, ${dryBlocks(cp.stdout).length} trials printed)`);
    if (/unknown arm/.test(cp.all)) no(`--arms ${arm} --checkpoints cp1: the arm ${arm} is not known: ${why(cp)}`);
    if (/^(Type|Reference|Syntax|Range)Error\b/m.test(cp.all)) no(`--arms ${arm} --checkpoints cp1 ends with a crash, not a refusal: ${why(cp)}`);
    if (dryBlocks(cp.stdout).length) no(`--arms ${arm} --checkpoints cp1 still prints a trial`);
  }
  // The same arm on a theme that has acceptance/ is taken: the refusals above are about the checkpoint.
  const ok = dry("gate", "t1-hard");
  if (ok.status !== 0) no(`--arms gate --checkpoints t1-hard ends with exit ${ok.status}: ${why(ok)}`);
  return `gate on t0 is refused with a message that names t0 and acceptance/ ("${why(t0).slice(0, 120)}"); gate and examine on cp1 are refused; gate on t1-hard is taken`;
});
