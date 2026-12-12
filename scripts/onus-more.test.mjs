import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { atLockLine, chainFaults, checkPlace, refusal } from "./onus-more.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("each lock of this repository gives no fault of the lock chain", (t) => {
  const git = (...args) => { try { return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; } };
  // A copy with no git history (a locked check copies the work tree), or a shallow clone, has no plan commits.
  if (git("rev-parse", "--is-shallow-repository") !== "false" || git("rev-parse", "--show-toplevel") !== ROOT) return t.diagnostic("no full git history here: no lock chain to read");
  for (const sprint of readdirSync(join(ROOT, "acceptance"))) {
    const path = join(ROOT, "acceptance", sprint, "LOCK.json");
    if (!existsSync(path) || !git("log", "--format=%H", "-1", "--", `acceptance/${sprint}/LOCK.json`)) continue;
    assert.deepEqual(chainFaults(ROOT, sprint, JSON.parse(readFileSync(path, "utf8"))).found, [], sprint);
  }
});

test("refusal: a timeout, a check that cannot start, a signal and exit 0 with no output; an exit code is no refusal", () => {
  assert.deepEqual(["timeout", "error", "SIGKILL", "SIGTERM", "no result", 1, 2, 0].map((exit) => refusal({ exit })),
    ["timeout", "cannot start", "signal", "signal", "no output", null, null, null]);
});

test("atLockLine: only for tests that fail now and failed at the lock; it says if the output is the same", () => {
  const now = { pass: false, output: "broken" };
  assert.equal(atLockLine({ exit: 1, output: "broken" }, now), "The tests failed at the lock too (1); the output is the same.");
  assert.equal(atLockLine({ exit: 1, output: "other" }, now), "The tests failed at the lock too (1); the output is not the same.");
  assert.equal(atLockLine({ exit: 0, output: "" }, now), null);
  assert.equal(atLockLine(undefined, now), null); // a lock with no testsAtLock: its tests passed
  assert.equal(atLockLine({ exit: 1, output: "broken" }, { pass: true, output: "" }), null);
});

test("checkPlace: the cwd and the env that a check states in its first 5 lines; a cwd out of the repository is a fault", () => {
  const root = mkdtempSync(join(tmpdir(), "onus-place-"));
  try {
    const put = (text) => { writeFileSync(join(root, "c.sh"), text); return checkPlace(root, "c.sh"); };
    assert.deepEqual(put("echo hi\n"), { cwd: root, env: {}, fault: null });
    assert.deepEqual(put("# level: surface\n# cwd: lib\n# env: A=1\n#  ENV: B=$ONUS_ROOT/x y \n"), { cwd: join(root, "lib"), env: { A: "1", B: `${root}/x y` }, fault: null });
    assert.deepEqual(put("// cwd: .\n// env: no value\n"), { cwd: root, env: {}, fault: null });
    assert.equal(put("a\nb\nc\nd\ne\n# cwd: lib\n").cwd, root);
    for (const out of ["..", "lib/../..", "/tmp"]) assert.match(put(`# cwd: ${out}\n`).fault, /is not in the repository/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
