// level: test
// Behaviour test: the tests in scripts/ pass, and the test files that import ./onus-more.mjs or ./onus-probe.mjs
// have at least 3 tests whose names say "level" and "lock", "evidence", "check", "surface", "structure" or
// "stated" (an earlier test of a Uses chain says "level" alone): one for each rule, the refusal at lock and at
// --add, the old lock, the evidence.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ENV, ROOT, check, fail } from "./lib.mjs";

check(() => {
  const dir = join(ROOT, "scripts");
  const tests = readdirSync(dir).filter((f) => f.endsWith(".test.mjs"));
  const files = tests.filter((f) => /["']\.\/onus-(more|probe)\.mjs["']/.test(readFileSync(join(dir, f), "utf8")));
  const names = files.flatMap((f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\btest\(\s*(["'`])(.*?)\1/g)].map((m) => m[2]));
  const level = names.filter((x) => /\blevels?\b/i.test(x) && /\b(lock|evidence|checks?|surface|structure|stated)\b/i.test(x));
  if (level.length < 3) fail(`${level.length} tests in the files that import onus-more.mjs or onus-probe.mjs have names that say "level" with "lock", "evidence", "check", "surface", "structure" or "stated"; wanted at least 3 (one for each rule)`);
  const r = spawnSync("node", ["--test", ...tests.map((f) => join("scripts", f))], { cwd: ROOT, encoding: "utf8", env: ENV, timeout: 600_000 });
  if (r.status !== 0) fail(`the tests in scripts/ gave exit ${r.status}: ${`${r.stdout}${r.stderr}`.split("\n").filter((l) => /not ok|fail/i.test(l)).slice(0, 5).join(" | ")}`);
  return `the tests in scripts/ pass (${tests.length} files), with ${level.length} tests of the levels`;
});
