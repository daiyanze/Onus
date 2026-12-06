// level: test
// Behaviour test: the tests in scripts/ pass, and the test files that import ./onus-more.mjs or ./onus-probe.mjs
// have at least 2 tests whose names say "level" (the refusal of `onus lock` and `--add`, and the counts in the
// evidence); the earlier test of a Uses chain does not count. Then `npm run test:bench` passes.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ENV, ROOT, check, fail } from "./lib.mjs";

const bad = (r) => `${r.stdout}${r.stderr}`.split("\n").filter((l) => /not ok|fail/i.test(l)).slice(0, 5).join(" | ");

check(() => {
  const dir = join(ROOT, "scripts");
  const tests = readdirSync(dir).filter((f) => f.endsWith(".test.mjs"));
  const files = tests.filter((f) => /["']\.\/onus-(more|probe)\.mjs["']/.test(readFileSync(join(dir, f), "utf8")));
  const names = files.flatMap((f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\btest\(\s*(["'`])(.*?)\1/g)].map((m) => m[2]));
  const level = names.filter((n) => /\blevels?\b/i.test(n) && !/\bUses\b/.test(n));
  if (level.length < 2) fail(`${level.length} tests in the files that import onus-more.mjs or onus-probe.mjs have names that say "level"; wanted at least 2 (the refusal and the counts in the evidence)`);
  const r = spawnSync("node", ["--test", ...tests.map((f) => join("scripts", f))], { cwd: ROOT, encoding: "utf8", env: ENV, timeout: 600_000 });
  if (r.status !== 0) fail(`the tests in scripts/ gave exit ${r.status}: ${bad(r)}`);
  const b = spawnSync("npm", ["run", "test:bench"], { cwd: ROOT, encoding: "utf8", env: ENV, timeout: 600_000 });
  if (b.status !== 0) fail(`npm run test:bench gave exit ${b.status}: ${bad(b)}`);
  return `the tests in scripts/ pass (${tests.length} files), with ${level.length} tests of the levels, and npm run test:bench passes`;
});
