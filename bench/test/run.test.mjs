// run.mjs with a fake runtime: what a trial records in odd cases.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { run } from "../lib/proc.mjs";
import { rateLimitLines } from "../lib/usage.mjs";
import { BENCH } from "../lib/workspace.mjs";

const HIDDEN = join(BENCH, "test/onus-test");
const FAKE = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}` };
/** FAKE without any variable that looks like a secret: what a harness under --gateway must start with. */
const CLEAN = Object.fromEntries(Object.entries(FAKE).filter(([k]) => !/(_KEY|_APIKEY|_TOKEN|_SECRET|_PASSWORD|_PASSWD|_CREDENTIALS?)$/i.test(k)));

/** One t1-hard trial of `none` on the fake runtime, with extra environment; returns the result and the exit. */
function trial(env, args = [], base = FAKE) {
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t1-hard", "--hidden", HIDDEN, "--results", results, "--logs", logs, ...args], { env: { ...base, ...env } });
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
  // Graded on the workspace as left: the seed still runs (R01 of the stand-in grader), and nothing else passes.
  assert.equal(j.score.requirements.length, 23);
  assert.deepEqual(j.score.requirements.filter((r) => r.actual === "pass").map((r) => r.id), ["R01"]);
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

test("--gateway takes a loopback URL only", () => {
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "claude", "--gateway", "https://example.com", "--checkpoints", "t1-hard", "--dry-run"]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /loopback/);
});

test("--gateway: the harness refuses to start while it holds a key, so the trial cannot read one from it", () => {
  const t = trial({ FAKE_PI_ENV: "1", FAKE_API_KEY: "x-fake-key-value", ANTHROPIC_AUTH_TOKEN: "y-fake-token-value" }, ["--gateway", "http://127.0.0.1:9"], CLEAN);
  assert.equal(t.r.code, 1);
  assert.match(t.r.stderr, /refused\. This process holds ANTHROPIC_AUTH_TOKEN, FAKE_API_KEY;/);
  assert.ok(!t.r.stderr.includes("x-fake-key-value"), "names only, no value");
  assert.equal(t.json.length, 0, "no trial ran");
  assert.equal(run("grep", ["-rlE", "x-fake-key-value|y-fake-token-value", t.logs]).stdout.trim(), "");
  clean(t);
});

test("--gateway: with a clean harness the trial gets the URL, a placeholder token and no key; replay keeps --gateway", () => {
  const env = CLEAN;
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t1-hard", "--hidden", HIDDEN, "--results", results, "--logs", logs, "--gateway", "http://127.0.0.1:9"], { env: { ...env, FAKE_PI_ENV: "1" } });
  assert.equal(r.code, 0, r.stderr + r.stdout);
  const trialEnv = JSON.parse(run("grep", ["-rh", "\"type\":\"env\"", logs]).stdout.trim().split("\n")[0]).env;
  assert.equal(trialEnv.ANTHROPIC_BASE_URL, "http://127.0.0.1:9");
  assert.equal(trialEnv.ANTHROPIC_AUTH_TOKEN, "bench-placeholder");
  const j = JSON.parse(readFileSync(run("find", [results, "-name", "*.json"]).stdout.trim(), "utf8"));
  assert.equal(j.gateway, true);
  const c = j.evidence.replay.command;
  assert.equal(c[c.indexOf("--gateway") + 1], "http://127.0.0.1:9");
  clean({ results, logs });
});

test("a cap stops the run when a trial reports no usage: its cost is unknown", () => {
  const t = trial({ FAKE_PI_HANG: "nostatus" }, ["--timeout-min", "0.05", "--trials", "3", "--cap-usd", "1"]);
  assert.equal(t.json.length, 1);
  assert.match(t.r.stdout, /cap: stopped\. .* has no known cost \(no usage, or no price and no estimate from the runtime\).*; 2 trials left, not run/);
  clean(t);
});

test("--cap-usd stops before the trial that could pass the cap, and says what ran, cost and was left", () => {
  // The fake runtime reports US$0.03 a trial; with a cap of 0.05 the second trial could pass it.
  const t = trial({}, ["--cap-usd", "0.05", "--trials", "3"]);
  assert.equal(t.r.code, 0, t.r.stderr);
  assert.equal(t.json.length, 1);
  assert.match(t.r.stdout, /cap reached \(--cap-usd 0\.05\): ran 1 trials, cost \$0\.030 \(at the peak price where a price is known, else the runtime's own estimate\), \d+ raw tokens; 2 trials left, not run/);
  clean(t);
});

test("--cap-tokens stops the same way on raw tokens", () => {
  const t = trial({}, ["--cap-tokens", "300", "--trials", "3"]);
  assert.equal(t.json.length, 1);
  assert.match(t.r.stdout, /cap reached \(--cap-tokens 300\): ran 1 trials/);
  clean(t);
});

test("--parallel 3 runs at most 3 trials of one arm at once, and each result records parallel", () => {
  const trace = join(mkdtempSync(join(tmpdir(), "bench-trace-")), "trace.txt");
  const t = trial({ FAKE_PI_TRACE: trace, FAKE_PI_DELAY_MS: "300" }, ["--parallel", "3", "--trials", "6"]);
  assert.equal(t.r.code, 0, t.r.stderr);
  assert.equal(t.json.length, 6);
  for (const j of t.json) assert.equal(j.parallel, 3);
  let now = 0;
  let most = 0;
  const events = readFileSync(trace, "utf8").trim().split("\n").map((l) => l.split(" ")).sort((a, b) => Number(a[2]) - Number(b[2]) || (a[0] === "end" ? -1 : 1));
  for (const [kind] of events) { now += kind === "start" ? 1 : -1; most = Math.max(most, now); }
  assert.ok(most <= 3, `at most 3 at once, saw ${most}`);
  assert.ok(most >= 2, `trials did overlap, saw ${most}`);
  clean(t);
});

test("a trial whose output holds two 429 lines has rateLimited 2", () => {
  const t = trial({ FAKE_PI_429: "2" });
  assert.equal(t.json[0].rateLimited, 2);
  clean(t);
});

test("--cap-usd with --parallel 2 counts the running trials at the dearest seen", () => {
  // US$0.03 a trial. Round 1 runs two (0.06). In round 2, a third fits (0.09); a fourth, with the third running, could pass 0.10.
  const t = trial({}, ["--cap-usd", "0.10", "--parallel", "2", "--trials", "6"]);
  assert.equal(t.json.length, 3, t.r.stdout);
  assert.match(t.r.stdout, /cap reached \(--cap-usd 0\.1\): ran 3 trials/);
  clean(t);
});

test("rateLimited counts real rate limits only: a token count or a cost of 429 is not one", () => {
  const t = trial({ FAKE_PI_429_NOISE: "1" });
  assert.equal(t.json[0].rateLimited, 0);
  clean(t);
  assert.equal(rateLimitLines(["Error: 429 Too Many Requests", "rate_limit_error (429)", '{"status":429}', "HTTP/1.1 429", '"output":429', "cost 0.429", "429 lines of code"].join("\n")), 4);
});

test("--parallel: a trial's time cap fires on time while another trial is being graded", () => {
  // Trial 1 finishes at once and leaves a ledger.mjs that takes 6 s; the stand-in grader runs it once.
  // Trial 2 hangs; its cap is 1.8 s. In one process, the grading would hold its timer for those 6 s.
  const order = join(mkdtempSync(join(tmpdir(), "bench-order-")), "order");
  const t = trial({ FAKE_PI_ORDER: order }, ["--parallel", "2", "--trials", "2", "--timeout-min", "0.03"]);
  const hung = t.json.find((j) => j.timedOut);
  assert.ok(hung, t.r.stdout + t.r.stderr);
  assert.ok(hung.durationMs < 4000, `stopped after ${hung.durationMs} ms, cap 1800`);
  // The other trial was graded on its slow ledger.mjs, which ran to its end: R01 passes.
  assert.equal(t.json.find((j) => !j.timedOut).score.passed, 1);
  clean(t);
});

/** A hidden folder whose t1-hard grader is the stand-in one with `extra` added. */
function hiddenWith(extra) {
  const dir = mkdtempSync(join(tmpdir(), "bench-hidden-"));
  mkdirSync(join(dir, "hidden/t1-hard"), { recursive: true });
  writeFileSync(join(dir, "hidden/t1-hard/grader.mjs"), readFileSync(join(HIDDEN, "hidden/t1-hard/grader.mjs"), "utf8") + extra);
  return dir;
}

test("a grader that leaves a timer open does not hang the run: the grading process exits", () => {
  const hidden = hiddenWith("\nsetInterval(() => {}, 1000);\n");
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t1-hard", "--hidden", hidden, "--results", results, "--logs", logs], { env: FAKE, timeout: 60_000 });
  assert.equal(r.code, 0, r.stderr + r.stdout);
  assert.equal(JSON.parse(readFileSync(run("find", [results, "-name", "*.json"]).stdout.trim(), "utf8")).score.passed, 1);
  for (const d of [hidden, results, logs]) rmSync(d, { recursive: true, force: true });
});

test("a grader that throws a value with no message is recorded as a grader error; the run goes on", () => {
  const hidden = hiddenWith('\nexport function grade() { throw "bad input"; }\n'.replace("export function grade", "export function grade2"));
  writeFileSync(join(hidden, "hidden/t1-hard/grader.mjs"), 'export function grade() { throw "bad input"; }\n');
  const results = mkdtempSync(join(tmpdir(), "bench-results-"));
  const logs = mkdtempSync(join(tmpdir(), "bench-logs-"));
  const r = run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--arms", "none", "--checkpoints", "t1-hard", "--trials", "2", "--hidden", hidden, "--results", results, "--logs", logs], { env: FAKE });
  const files = run("find", [results, "-name", "*.json"]).stdout.trim().split("\n");
  assert.equal(files.length, 2, r.stderr + r.stdout);
  for (const f of files) assert.deepEqual(JSON.parse(readFileSync(f, "utf8")).score, { pass: false, graderError: "bad input" });
  for (const d of [hidden, results, logs]) rmSync(d, { recursive: true, force: true });
});
