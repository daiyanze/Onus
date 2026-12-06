// level: test
// Behaviour test: the test files in scripts/ that import ./onus-more.mjs or ./onus-probe.mjs have at least 2 tests
// whose names say "level" (the refusal of `onus lock` and `--add`, and the counts in the evidence); the earlier
// test of a Uses chain does not count. The files that hold those tests pass under `node --test`. (Only those files
// run: the gate gives a check 120 s, and the full suites take about 112 s. CI runs `npm test` and `npm run test:bench`.)
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ENV, ROOT, check, fail } from "./lib.mjs";

const bad = (r) => `${r.stdout}${r.stderr}`.split("\n").filter((l) => /not ok|fail/i.test(l)).slice(0, 5).join(" | ");

check(() => {
  const dir = join(ROOT, "scripts");
  const tests = readdirSync(dir).filter((f) => f.endsWith(".test.mjs"));
  const files = tests.filter((f) => /["']\.\/onus-(more|probe)\.mjs["']/.test(readFileSync(join(dir, f), "utf8")));
  const isLevel = (n) => /\blevels?\b/i.test(n) && !/\bUses\b/.test(n);
  const levelOf = (f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\btest\(\s*(["'`])(.*?)\1/g)].map((m) => m[2]).filter(isLevel);
  const level = files.flatMap(levelOf);
  const run = files.filter((f) => levelOf(f).length > 0);
  if (level.length < 2) fail(`${level.length} tests in the files that import onus-more.mjs or onus-probe.mjs have names that say "level"; wanted at least 2 (the refusal and the counts in the evidence)`);
  const r = spawnSync("node", ["--test", ...run.map((f) => join("scripts", f))], { cwd: ROOT, encoding: "utf8", env: ENV, timeout: 100_000 });
  if (r.status !== 0) fail(`the test files with the tests of the levels gave exit ${r.status}: ${bad(r)}`);
  return `the ${run.length} test files with the ${level.length} tests of the levels pass (files that import onus-more.mjs or onus-probe.mjs)`;
});
