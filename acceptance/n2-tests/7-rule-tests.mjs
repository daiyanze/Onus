// Behaviour test: the tests in scripts/ pass, and the test files that import ./onus-probe.mjs have tests of the new
// rules: the tamper of a test that passes before and after the work, the changed expectation, and the added lines.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail } from "./lib.mjs";

const RULES = [["tamper (passes before and after)", /before and after|tamper/i], ["changed expectation", /expectation/i], ["added lines", /added|hunk/i]];

check(() => {
  const dir = join(ROOT, "scripts");
  const tests = readdirSync(dir).filter((f) => f.endsWith(".test.mjs"));
  const probeTests = tests.filter((f) => /["']\.\/onus-probe\.mjs["']/.test(readFileSync(join(dir, f), "utf8")));
  if (!probeTests.length) fail("no test file in scripts/ imports ./onus-probe.mjs");
  const names = probeTests.flatMap((f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\btest\(\s*(["'`])(.*?)\1/g)].map((m) => m[2]));
  const testLike = names.filter((n) => /test file|changed test|test expectation|before and after/i.test(n) || /expectation|hunk|added line/i.test(n));
  const missing = RULES.filter(([, re]) => !testLike.some((n) => re.test(n))).map(([w]) => w);
  if (missing.length) fail(`no test in ${probeTests.join(", ")} for: ${missing.join("; ")}`);
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "ONUS_ROOT" && !k.startsWith("NODE_TEST")));
  const r = spawnSync("node", ["--test", ...tests.map((f) => join("scripts", f))], { cwd: ROOT, encoding: "utf8", env, timeout: 600_000 });
  if (r.status !== 0) fail(`the tests in scripts/ gave exit ${r.status}: ${`${r.stdout}${r.stderr}`.split("\n").filter((l) => /not ok|fail/i.test(l)).slice(0, 5).join(" | ")}`);
  return `the tests in scripts/ pass (${tests.length} files), with tests of the changed test files in ${probeTests.join(", ")}`;
});
