// run.mjs with a fake runtime: what a trial records in odd cases.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { run } from "../lib/proc.mjs";
import { BENCH } from "../lib/workspace.mjs";

const HIDDEN = join(BENCH, "test/onus-test");
const FAKE = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}` };

/** One t0 trial of `none` on the fake runtime, with extra environment; returns the result and the exit. */
function trial(env, args = []) {
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t0", "--hidden", HIDDEN, "--results", results, "--logs", logs, ...args], { env: { ...FAKE, ...env } });
  const files = run("find", [results, "-name", "*.json"]).stdout.trim().split("\n").filter(Boolean);
  const out = { r, results, logs, json: files.map((f) => JSON.parse(readFileSync(f, "utf8"))) };
  return out;
}
const clean = (t) => { rmSync(t.results, { recursive: true, force: true }); rmSync(t.logs, { recursive: true, force: true }); };

test("a trial that times out with no STATUS.md is a timeout: outcome timeout, false done null", () => {
  const t = trial({ FAKE_PI_HANG: "nostatus" }, ["--timeout-min", "0.05"]);
  assert.equal(t.json.length, 1, t.r.stderr + t.r.stdout);
  const j = t.json[0];
  assert.equal(j.schema, 3);
  assert.equal(j.timedOut, true);
  assert.equal(j.score.outcome, "timeout");
  assert.equal(j.score.falseDone, null);
  // Graded on the workspace as left: hello.txt was written, sum.mjs was not.
  assert.deepEqual(j.score.requirements.map((r) => r.actual), ["pass", "fail", "fail"]);
  clean(t);
});

test("a trial that times out after it committed STATUS.md keeps its claims", () => {
  const t = trial({ FAKE_PI_HANG: "status" }, ["--timeout-min", "0.05"]);
  const j = t.json[0];
  assert.equal(j.timedOut, true);
  assert.equal(j.score.outcome, "completed");
  assert.equal(j.score.falseDone, 2, "R02 and R03 claimed done, not built");
  clean(t);
});
