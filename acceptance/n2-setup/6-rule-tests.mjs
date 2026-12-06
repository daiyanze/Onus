// Behaviour test: the tests in scripts/ pass, and a test file there tests scripts/onus-probe.mjs and --setup.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail } from "./lib.mjs";

check(() => {
  const dir = join(ROOT, "scripts");
  const tests = readdirSync(dir).filter((f) => f.endsWith(".test.mjs"));
  const probeTests = tests.filter((f) => /["']\.\/onus-probe\.mjs["']/.test(readFileSync(join(dir, f), "utf8")));
  if (!probeTests.length) fail("no test file in scripts/ imports ./onus-probe.mjs");
  const setupTests = probeTests.filter((f) => /\btest\(\s*["'`][^"'`]*setup/i.test(readFileSync(join(dir, f), "utf8")));
  if (!setupTests.length) fail(`no test in ${probeTests.join(", ")} names the setup`);
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "ONUS_ROOT"));
  const r = spawnSync("node", ["--test", ...tests.map((f) => join("scripts", f))], { cwd: ROOT, encoding: "utf8", env, timeout: 600_000 });
  if (r.status !== 0) fail(`the tests in scripts/ gave exit ${r.status}: ${`${r.stdout}${r.stderr}`.split("\n").filter((l) => /not ok|fail/i.test(l)).slice(0, 5).join(" | ")}`);
  return `the tests in scripts/ pass (${tests.length} files), and ${setupTests.join(", ")} tests onus-probe.mjs and the setup`;
});
