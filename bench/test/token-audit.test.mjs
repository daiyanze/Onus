// Roles of a trial's transcripts, and what a killed Claude Code trial still records.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { run } from "../lib/proc.mjs";
import { auditFiles, methodRan } from "../lib/token-audit.mjs";
import { BENCH } from "../lib/workspace.mjs";

const SET = join(BENCH, "test/fixtures/role-transcripts");
const FILES = ["s9.jsonl", "subagents/agent-r1.jsonl", "subagents/agent-c1.jsonl"].map((f) => join(SET, f));

test("roles: writer, reviewer (names cross-examine), checks (acceptance checks), with weighted tokens", () => {
  const a = auditFiles(FILES);
  assert.deepEqual(Object.keys(a.byRole), ["writer", "reviewer", "checks"]);
  // Weighted = input + 1.25 cache write + 0.1 cache read + 5 output.
  assert.deepEqual([a.byRole.writer.weighted, a.byRole.reviewer.weighted, a.byRole.checks.weighted], [1870, 850, 450]);
  assert.equal(a.reviewRan, true);
  assert.deepEqual(a.skillsLoaded, ["brief", "docket"]);
});

test("each role keeps its output split and the names of the tools it called, with no argument", () => {
  const r = auditFiles(FILES).byRole;
  assert.deepEqual(r.reviewer.output, { tokens: 40, thinking: 0, text: 40 });
  assert.deepEqual(r.writer.output, { tokens: 60, thinking: 30, text: 30 });
  assert.deepEqual(r.reviewer.tools, { Bash: 2, Read: 1 });
  assert.ok(!JSON.stringify(r).includes("SECRET-ARG"), "no tool argument is kept");
});

test("reviewRan is false with no reviewer, and when the only subagent prompt says `review the acceptance checks`", () => {
  assert.equal(auditFiles([FILES[0]]).reviewRan, false);
  assert.equal(auditFiles([FILES[0], FILES[2]]).reviewRan, false);
  assert.ok(readFileSync(FILES[2], "utf8").includes("review the acceptance checks"));
});

test("methodRan: a transcript that loads brief and docket is true; one that loads neither is false", () => {
  const roles = { issue: "take-case", run: "docket", review: "cross-examine", plan: "brief" };
  assert.equal(methodRan(auditFiles([FILES[0]]).skillsLoaded, roles), true);
  assert.equal(methodRan(auditFiles([FILES[1]]).skillsLoaded, roles), false);
  assert.equal(methodRan(["brief"], roles), false, "both skills, not one");
  assert.equal(methodRan(["brief", "docket"], { review: "cross-examine", plan: null, run: null }), false, "an arm that installed neither");
});

/** One t0 trial of an arm on the fake Claude Code, with HOME in a temp folder; returns the result. */
function claudeTrial(arm, env = {}, args = [], checkpoint = "t0") {
  const home = mkdtempSync(join(tmpdir(), "bench-home-"));
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--arms", arm, "--checkpoints", checkpoint, "--hidden", join(BENCH, "test/onus-test"), "--results", results, "--logs", logs, ...args],
    { env: { ...process.env, HOME: home, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}`, ...env } });
  const file = run("find", [results, "-name", "*.json"]).stdout.trim();
  const json = file ? JSON.parse(readFileSync(file, "utf8")) : null;
  for (const d of [home, results, logs]) rmSync(d, { recursive: true, force: true });
  return { r, json };
}

test("run.mjs: a Claude Code trial killed at the timeout still has usage and tokens by role from its transcripts", () => {
  const { r, json } = claudeTrial("examine", { FAKE_CLAUDE_HANG: "1" }, ["--timeout-min", "0.05"], "t1-hard");
  assert.ok(json, r.stderr + r.stdout);
  assert.equal(json.timedOut, true);
  assert.ok(json.usage.total > 0, JSON.stringify(json.usage));
  assert.notEqual(json.tokensByRole, null);
  assert.deepEqual(Object.keys(json.tokensByRole), ["writer", "reviewer", "checks"]);
  assert.equal(json.reviewRan, true);
  // The fake runtime never ran `onus verify`: the run log is empty.
  assert.equal(json.methodRan, false);
  // No tool argument reaches the result file: the fixture's reviewer ran a Bash command holding a marker.
  assert.ok(!JSON.stringify(json).includes("SECRET-ARG"));
});

test("run.mjs: methodRan is null for none, whatever its transcript loads; reviewRan comes from the transcript", () => {
  const { json } = claudeTrial("none");
  assert.equal(json.methodRan, null);
  assert.equal(json.reviewRan, true);
});

test("report.mjs: tokens by role print each role's weighted tokens with the total", () => {
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const out = join(results, "R.md");
  const base = JSON.parse(readFileSync(join(BENCH, "test/fixture-results/claude/claude-opus-5-5/onus-0.4.0+abc1234/t0/t1.json"), "utf8"));
  const roles = auditFiles(FILES).byRole;
  mkdirSync(join(results, "a"), { recursive: true });
  writeFileSync(join(results, "a/t1.json"), JSON.stringify({ ...base, schema: 3, tokensByRole: roles }));
  assert.equal(run("node", [join(BENCH, "report.mjs"), "--results", results, "--out", out]).code, 0);
  assert.match(readFileSync(out, "utf8"), /tokens by role: writer 1,870 of 3,170, reviewer 850 of 3,170, checks 450 of 3,170 weighted;/);
  rmSync(results, { recursive: true, force: true });
});
