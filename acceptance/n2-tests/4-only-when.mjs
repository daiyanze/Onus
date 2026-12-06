// Real surface: the steps run only for a sprint whose lock has a test command and whose tests passed at the lock.
// The same weakened work: with a lock that has no testsAtLock, ci gives tamper (it counts as tests that passed);
// with tests that failed at the lock, or with --no-tests, ci says nothing of the test file and passes.
import { check, fail, fixture, linesWith, wantCi, weakened } from "./lib.mjs";

check(() => {
  const named = (r) => linesWith(r, "lib.test.mjs").filter((l) => /before and after|expectation/.test(l));
  // No testsAtLock in the lock: counts as tests that passed.
  const a = weakened({ edit: ({ testsAtLock, ...rest }) => rest }).ci();
  wantCi(a, 2, "tamper", "a lock with no testsAtLock");
  if (!linesWith(a, "passes before and after the work", "lib.test.mjs").length) fail(`a lock with no testsAtLock: no line "the test passes before and after the work: lib.test.mjs" in:\n${a.all.trim()}`);
  // Tests that failed at the lock: a second test file that needs ready.txt, which the work brings.
  const ready = 'import assert from "node:assert/strict";\nimport test from "node:test";\nimport { existsSync } from "node:fs";\n\ntest("ready", () => {\n  assert.ok(existsSync("ready.txt"));\n});\n';
  const fb = weakened({ base: { "ready.test.mjs": ready }, flags: ["--tests", "node --test lib.test.mjs ready.test.mjs"], extra: { "ready.txt": "yes\n" } });
  const lock = JSON.parse(fb.read("acceptance/s1/LOCK.json"));
  if (!lock.testsAtLock || lock.testsAtLock.exit === 0) fixture("the tests did not fail at the lock");
  const b = fb.ci();
  wantCi(b, 0, "pass", "a lock whose tests failed at the lock");
  if (named(b).length) fail(`tests that failed at the lock: ci named the test file: ${named(b).join(" | ")}`);
  // No test command.
  const c = weakened({ flags: ["--no-tests"] }).ci();
  wantCi(c, 0, "pass", "a lock with no test command");
  if (named(c).length) fail(`no test command: ci named the test file: ${named(c).join(" | ")}`);
  return "the steps run for a lock with a test command whose tests passed at the lock (no testsAtLock: tamper), and not when the tests failed at the lock or there is no test command (pass)";
});
