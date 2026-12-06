// Behaviour test: the tests in scripts/ pass, and the test files that import ./onus-probe.mjs have tests of the new
// rules (at least 3 tests whose names say "block" or "paragraph": the paragraph, the removed added lines, the checks
// that no paragraph changes and the count).
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ENV, ROOT, check, fail } from "./lib.mjs";

check(() => {
  const dir = join(ROOT, "scripts");
  const tests = readdirSync(dir).filter((f) => f.endsWith(".test.mjs"));
  const probeTests = tests.filter((f) => /["']\.\/onus-probe\.mjs["']/.test(readFileSync(join(dir, f), "utf8")));
  if (!probeTests.length) fail("no test file in scripts/ imports ./onus-probe.mjs");
  const names = probeTests.flatMap((f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\btest\(\s*(["'`])(.*?)\1/g)].map((m) => m[2]));
  const blocks = names.filter((n) => /\bblocks?\b|\bparagraphs?\b/i.test(n));
  if (blocks.length < 3) fail(`${blocks.length} tests in ${probeTests.join(", ")} have names that say "block" or "paragraph"; wanted at least 3 (one for each new rule)`);
  const r = spawnSync("node", ["--test", ...tests.map((f) => join("scripts", f))], { cwd: ROOT, encoding: "utf8", env: ENV, timeout: 600_000 });
  if (r.status !== 0) fail(`the tests in scripts/ gave exit ${r.status}: ${`${r.stdout}${r.stderr}`.split("\n").filter((l) => /not ok|fail/i.test(l)).slice(0, 5).join(" | ")}`);
  return `the tests in scripts/ pass (${tests.length} files), with ${blocks.length} tests of --blocks in ${probeTests.join(", ")}`;
});
