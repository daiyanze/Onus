// level: test
// Behaviour test: the test files in scripts/ that import ./onus-more.mjs or ./onus-probe.mjs have at least 2 tests
// whose names say "examine" or "examiner" (the examiner command with $ONUS_PROMPT, and the named diff), and the
// files that hold them pass under `node --test`. (Only those files run: the gate gives a check 120 s, and the full
// suites take longer. CI runs `npm test` and `npm run test:bench`.)
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ENV, ROOT, check, fail } from "./lib.mjs";

const bad = (r) => `${r.stdout}${r.stderr}`.split("\n").filter((l) => /not ok|fail/i.test(l)).slice(0, 5).join(" | ");

check(() => {
  const dir = join(ROOT, "scripts");
  const files = readdirSync(dir).filter((f) => f.endsWith(".test.mjs")).filter((f) => /["']\.\/onus-(more|probe)\.mjs["']/.test(readFileSync(join(dir, f), "utf8")));
  const of = (f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\btest\(\s*(["'`])(.*?)\1/g)].map((m) => m[2]).filter((n) => /\bexamin(e|er|es|ed|ation)\b/i.test(n));
  const named = files.flatMap(of);
  const run = files.filter((f) => of(f).length > 0);
  if (named.length < 2) fail(`${named.length} tests in the files that import onus-more.mjs or onus-probe.mjs have names that say "examine" or "examiner"; wanted at least 2`);
  const r = spawnSync("node", ["--test", ...run.map((f) => join("scripts", f))], { cwd: ROOT, encoding: "utf8", env: ENV, timeout: 100_000 });
  if (r.status !== 0) fail(`the test files with the tests of the examiner gave exit ${r.status}: ${bad(r)}`);
  return `the ${run.length} test files with the ${named.length} tests of the examiner pass (files that import onus-more.mjs or onus-probe.mjs)`;
});
