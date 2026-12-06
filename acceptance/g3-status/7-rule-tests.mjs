// Behaviour test: the tests in scripts/ pass, and the test files that import ./onus-more.mjs or ./onus-probe.mjs
// have at least 3 tests whose names say "status" (the states and the next action, --all, no file written).
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ENV, ROOT, check, fail } from "./lib.mjs";

check(() => {
  const dir = join(ROOT, "scripts");
  const tests = readdirSync(dir).filter((f) => f.endsWith(".test.mjs"));
  const files = tests.filter((f) => /["']\.\/onus-(more|probe)\.mjs["']/.test(readFileSync(join(dir, f), "utf8")));
  const names = files.flatMap((f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\btest\(\s*(["'`])(.*?)\1/g)].map((m) => m[2]));
  const status = names.filter((n) => /\bstatus\b/i.test(n));
  if (status.length < 3) fail(`${status.length} tests in the files that import onus-more.mjs or onus-probe.mjs have names that say "status"; wanted at least 3 (one for each rule)`);
  const r = spawnSync("node", ["--test", ...tests.map((f) => join("scripts", f))], { cwd: ROOT, encoding: "utf8", env: ENV, timeout: 600_000 });
  if (r.status !== 0) fail(`the tests in scripts/ gave exit ${r.status}: ${`${r.stdout}${r.stderr}`.split("\n").filter((l) => /not ok|fail/i.test(l)).slice(0, 5).join(" | ")}`);
  return `the tests in scripts/ pass (${tests.length} files), with ${status.length} tests of onus status`;
});
