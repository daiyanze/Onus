#!/usr/bin/env node
// Grades one trial in its own process, so that a grader's blocking work (a
// hidden suite run with spawnSync) never stops run.mjs from timing the
// trials still running beside it (`--parallel`). Reads the arguments as JSON
// from argv, prints the score as JSON on the last line of stdout, and exits:
// a grader that leaves a timer or a socket open must not keep it alive.
import { grade } from "./index.mjs";

const { checkpoint, dir, ws } = JSON.parse(process.argv[2]);
let out;
try {
  out = { score: await grade(checkpoint, dir, ws) };
} catch (e) {
  out = { error: String(e?.message || e) };
}
process.stdout.write(`\n${JSON.stringify(out)}\n`, () => process.exit(0));
