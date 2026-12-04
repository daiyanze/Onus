// Criterion 3: in a copy of the seed, `node --test` passes (and runs at least one test).
import { check, no, seedCopy, sh, THEME } from "./lib.mjs";

await check(() => {
  const copy = seedCopy();
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // a check may itself run under a test runner
  const r = sh(process.execPath, ["--test", "--test-reporter=tap"], { cwd: copy, env, timeout: 120_000 });
  const n = (k) => Number((r.stdout.match(new RegExp(`^# ${k} (\\d+)$`, "m")) ?? [])[1] ?? NaN);
  if (r.status !== 0) no(`node --test in a copy of ${THEME}/seed/ ends with exit ${r.status} (pass ${n("pass")}, fail ${n("fail")}): ${(r.stderr || r.stdout).trim().split("\n").slice(-3).join(" | ").slice(0, 300)}`);
  if (!(n("pass") >= 1) || n("fail") !== 0) no(`node --test in a copy of the seed ran no passing test (pass ${n("pass")}, fail ${n("fail")})`);
  return `node --test passes in a copy of ${THEME}/seed/: ${n("pass")} tests pass, 0 fail`;
});
