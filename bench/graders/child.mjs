#!/usr/bin/env node
// Grades one trial in its own process, so that a grader's blocking work (a
// hidden suite run with spawnSync) never stops run.mjs from timing the
// trials still running beside it (`--parallel`). Reads the arguments as JSON
// from argv, prints the score as JSON on the last line of stdout.
import { grade } from "./index.mjs";

const { checkpoint, dir, ws } = JSON.parse(process.argv[2]);
try {
  const score = await grade(checkpoint, dir, ws);
  console.log(`\n${JSON.stringify({ score })}`);
} catch (e) {
  console.log(`\n${JSON.stringify({ error: e.message })}`);
}
