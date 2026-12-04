// Criterion 9: bench/README.md names `t1-hard` in a command that runs it,
// and names `suite.sha256` of t1-hard. A text check: the sentences are the
// writer's.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { check, fixture, no, root } from "./lib.mjs";

await check(() => {
  const p = join(root, "bench/README.md");
  if (!existsSync(p)) fixture("bench/README.md is missing");
  const text = readFileSync(p, "utf8");
  if (!/\bt1-hard\b/.test(text)) no("bench/README.md does not name t1-hard");
  const cmd = text.split("\n").find((l) => /--checkpoints\s+\S*\bt1-hard\b/.test(l));
  if (!cmd) no("bench/README.md has no command line with --checkpoints t1-hard");
  if (!/suite\.sha256/.test(text)) no("bench/README.md does not name suite.sha256");
  return `bench/README.md names suite.sha256 and gives a command for t1-hard: ${cmd.trim().slice(0, 120)}`;
});
