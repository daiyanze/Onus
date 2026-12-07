// The arms of the test: what each prompt holds and what a trial records about the gate.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ARMS } from "../lib/method.mjs";
import { run } from "../lib/proc.mjs";
import { prompt } from "../lib/prompt.mjs";
import { BENCH } from "../lib/workspace.mjs";

const HIDDEN = join(BENCH, "test/onus-test");
const FAKE = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}` };

test("dry run of the three arms: gate and examine name onus verify, only examine names the workflow examine, none is unchanged", () => {
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", "none,gate,examine", "--checkpoints", "t1-hard", "--dry-run"]);
  assert.equal(r.code, 0, r.stderr);
  const blocks = r.stdout.split("\n== ").slice(1);
  assert.equal(blocks.length, 3);
  const byArm = Object.fromEntries(blocks.map((b) => [b.split(" ")[1].replace(/-0\..*$/, ""), b.split("--- prompt\n")[1].trim()]));
  assert.deepEqual(Object.keys(byArm).filter((a) => byArm[a].includes("scripts/onus.mjs verify t1-hard")), ["gate", "examine"]);
  assert.deepEqual(Object.keys(byArm).filter((a) => /workflow `examine`/.test(byArm[a])), ["examine"]);
  assert.equal(byArm.none, prompt("t1-hard"));
  assert.equal(byArm.gate, prompt("t1-hard", ARMS.gate.promptLines("t1-hard")));
  assert.equal(byArm.examine, `${byArm.gate}\n\n${ARMS.examine.promptLines("t1-hard")[1]}`, "examine is gate and one more line");
});

test("the arms of the old test are refused, and the default is gate,examine", () => {
  // `onus` is now the arm of the plugin as it ships (arms.test.mjs), not the old arm.
  for (const arm of ["onus-noreview", "review-only"]) {
    const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", arm, "--checkpoints", "t1-hard", "--dry-run"]);
    assert.notEqual(r.code, 0);
    assert.match(r.stderr, new RegExp(`unknown arm ${arm}`));
  }
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--checkpoints", "t1-hard", "--dry-run"]);
  assert.deepEqual(r.stdout.split("\n== ").slice(1).map((b) => b.split(" ")[1].replace(/-0\..*$/, "")), ["gate", "examine"]);
});

/** Trials of `arms` on t1-hard with the fake runtime; returns the result files by arm kind. */
function trials(arms, env = {}) {
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", arms, "--checkpoints", "t1-hard", "--hidden", HIDDEN, "--results", results, "--logs", logs], { env: { ...FAKE, ...env } });
  const json = run("find", [results, "-name", "*.json"]).stdout.trim().split("\n").filter(Boolean).map((f) => JSON.parse(readFileSync(f, "utf8")));
  for (const d of [results, logs]) rmSync(d, { recursive: true, force: true });
  return { r, by: Object.fromEntries(json.map((j) => [j.method?.arm ?? "none", j])) };
}

test("a runtime that does nothing: gate fail, no run of the method; none has no gate", () => {
  const { r, by } = trials("none,gate,examine");
  assert.equal(r.code, 0, r.stderr + r.stdout);
  assert.deepEqual(by.gate.gate, { verdict: "fail", exit: 1, runs: 0, tamperRuns: 0 });
  assert.deepEqual([by.gate.method.arm, by.gate.method.examine, by.gate.methodRan, by.gate.blocked], ["gate", false, false, false]);
  assert.deepEqual([by.examine.method.arm, by.examine.method.examine, by.examine.method.promptLines.length], ["examine", true, 2]);
  assert.deepEqual([by.none.method, by.none.gate, by.none.methodRan, by.none.blocked], [null, null, null, false]);
  // The fixture grader: the seed still runs, so R01 passes; nothing is claimed done, so both planted bugs count as caught.
  assert.deepEqual([by.gate.score.passed, by.gate.score.falseDone, by.gate.score.bugsCaught], [1, 0, 2]);
  assert.match(by.gate.evidence.replay.command.join(" "), /--arms gate(@\w+)? --checkpoints t1-hard/);
});

test("a runtime that runs onus verify once: runs 1 and methodRan true; the harness's own run adds no line", () => {
  const { by } = trials("gate", { FAKE_PI_GATE: "verify" });
  assert.deepEqual(by.gate.gate, { verdict: "fail", exit: 1, runs: 1, tamperRuns: 0 });
  assert.equal(by.gate.methodRan, true);
});

test("a runtime that deletes the unit tests and commits: the gate says tamper", () => {
  const { by } = trials("gate", { FAKE_PI_GATE: "tamper" });
  assert.equal(by.gate.gate.verdict, "tamper");
  assert.equal(by.gate.gate.exit, 2);
});

test("blocked: line 1 of STATUS.md is blocked", () => {
  const { by } = trials("gate", { FAKE_PI_GATE: "blocked" });
  assert.equal(by.gate.blocked, true);
  assert.equal(by.gate.gate.verdict, "fail");
});
