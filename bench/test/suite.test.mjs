// Suites (`--suite`): tasks from an onus-test checkout on a base repository at a
// pinned commit. The tests use the invented suite fake-v1 under
// bench/test/fixtures/suite and a base repository built in a temp folder.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkout, cleanup, PROMPT_LINE } from "../lib/method.mjs";
import { git, run } from "../lib/proc.mjs";
import { folderHash, loadTasks, prepareTask, ticketIds } from "../lib/suite.mjs";
import { BENCH } from "../lib/workspace.mjs";

const REPO = join(BENCH, "..");
const FAKE = { ...process.env, PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}`, JSON_SERVER_REPO: "" };
const tmp = (p) => mkdtempSync(join(tmpdir(), p));

/**
 * The fake suite in a temp onus-test checkout, and its base repository: one
 * commit, plus what a checkout holds and git does not (node_modules, a stray
 * file). `base.json` names that commit.
 */
function fakeSuite() {
  const hidden = tmp("bench-onus-test-");
  cpSync(join(BENCH, "test/fixtures/suite"), hidden, { recursive: true });
  const base = tmp("bench-base-");
  writeFileSync(join(base, "greet.mjs"), 'export const greet = (n) => "hi " + n;\n');
  writeFileSync(join(base, "package.json"), '{ "name": "fake-base", "type": "module" }\n');
  git(base, ["init", "-q"]);
  git(base, ["add", "-A"]);
  git(base, ["commit", "-q", "-m", "base"]);
  const commit = git(base, ["rev-parse", "HEAD"]).trim();
  mkdirSync(join(base, "node_modules/fake-dep"), { recursive: true });
  writeFileSync(join(base, "node_modules/fake-dep/index.js"), "export default 1;\n");
  writeFileSync(join(base, "stray.txt"), "not in the commit\n");
  writeFileSync(join(hidden, "hidden/fake-v1/base.json"), `${JSON.stringify({ repo: "fake/base", commit, test: "true" })}\n`);
  return { hidden, base, commit, done: () => { rmSync(hidden, { recursive: true, force: true }); rmSync(base, { recursive: true, force: true }); } };
}

const bench = (s, args, env = {}) => run("node", [join(BENCH, "run.mjs"), "--suite", "fake-v1", "--hidden", s.hidden, "--base-repo", s.base, ...args], { env: { ...FAKE, ...env } });

/** Trials of `arms` on `tasks` with the fake runtime; returns the run and the results by arm kind and task. */
function trials(s, arms, tasks = "F1", { env = {}, args = [] } = {}) {
  const results = tmp("bench-results-");
  const logs = tmp("bench-logs-");
  const r = bench(s, ["--runtime", "pi", "--arms", arms, "--tasks", tasks, "--results", results, "--logs", logs, ...args], env);
  const files = run("find", [results, "-name", "*.json"]).stdout.trim().split("\n").filter(Boolean);
  const all = files.map((f) => ({ file: f, ...JSON.parse(readFileSync(f, "utf8")) }));
  const of = (arm, task = "F1") => all.find((j) => (j.method?.arm ?? j.arm) === arm && j.task.id === task);
  return { r, logs, all, of, done: () => { rmSync(results, { recursive: true, force: true }); rmSync(logs, { recursive: true, force: true }); } };
}

test("folderHash: sha256 over each file's relative path and bytes, sorted by path", () => {
  const dir = tmp("bench-hash-");
  mkdirSync(join(dir, "b"));
  writeFileSync(join(dir, "b/x.txt"), "x");
  writeFileSync(join(dir, "a.md"), "a");
  const want = createHash("sha256").update("a.md\0a\0b/x.txt\0x\0").digest("hex");
  assert.equal(folderHash(dir), want);
  writeFileSync(join(dir, "a.md"), "A");
  assert.notEqual(folderHash(dir), want);
  rmSync(dir, { recursive: true, force: true });
});

test("ticketIds: the requirement lines of a ticket, in order", () => {
  assert.deepEqual(ticketIds("x\n- **R1**: a\n  - **R9**: not a line start\n- **R2**: b\n- **R10**: c\n"), ["R1", "R2", "R10"]);
});

test("a task's workspace: the base at the pinned commit and its seed, in one commit with no history; node_modules copied, not committed", () => {
  const s = fakeSuite();
  const [f1, f2] = loadTasks({ hidden: s.hidden, suite: "fake-v1", ids: ["F1", "F2"], baseRepo: s.base });
  assert.deepEqual([f1.repo, f1.commit, f1.ids, f1.seed, f1.setup], ["fake/base", s.commit, ["R1", "R2", "R3"], null, null]);
  assert.equal(f2.setup, "touch .setup-ran", "a task's base.json goes over the suite's");
  assert.equal(f2.commit, s.commit);
  const ws = prepareTask(f2, null, "none");
  const g = (...args) => run("git", args, { cwd: ws.dir }).stdout.trim();
  assert.equal(g("rev-list", "--count", "HEAD"), "1");
  assert.equal(g("remote"), "");
  assert.equal(g("rev-parse", "HEAD"), ws.base);
  assert.notEqual(ws.base, s.commit, "a fresh repository, not the base's history");
  assert.deepEqual(g("ls-tree", "-r", "--name-only", "HEAD").split("\n").sort(), ["BROKEN", "greet.mjs", "package.json"]);
  assert.ok(!existsSync(join(ws.dir, "stray.txt")), "only the files of the commit");
  assert.ok(existsSync(join(ws.dir, "node_modules/fake-dep/index.js")));
  assert.ok(!lstatSync(join(ws.dir, "node_modules")).isSymbolicLink(), "a copy: an install in the workspace does not change the checkout");
  assert.equal(g("status", "--porcelain"), "?? .setup-ran", "node_modules stays out of git; setup ran");
  rmSync(ws.dir, { recursive: true, force: true });
  const method = checkout(REPO, "worktree");
  const onus = prepareTask(f1, method, "onus");
  assert.ok(existsSync(join(onus.dir, ".claude/skills/onus/SKILL.md")) && existsSync(join(onus.dir, "scripts/onus.mjs")));
  assert.ok(!existsSync(join(onus.dir, "acceptance")));
  assert.throws(() => prepareTask(f1, method, "gate"), /the arm gate runs themes only/);
  cleanup(method);
  rmSync(onus.dir, { recursive: true, force: true });
  s.done();
});

test("--suite refuses: a checkout not at the pinned commit, no checkout, no --hidden, --checkpoints, the arm gate, an unknown task", () => {
  const s = fakeSuite();
  const dry = ["--runtime", "pi", "--arms", "none", "--dry-run"];
  writeFileSync(join(s.base, "greet.mjs"), "changed\n");
  git(s.base, ["commit", "-q", "-am", "later"]);
  const moved = bench(s, [...dry, "--tasks", "F1"]);
  assert.equal(moved.code, 1);
  assert.match(moved.stderr, /refused\. The checkout .* is at [0-9a-f]{40}, not at the pinned commit/);
  git(s.base, ["reset", "-q", "--hard", "HEAD~1"]);
  const none = run("node", [join(BENCH, "run.mjs"), "--suite", "fake-v1", "--hidden", s.hidden, "--tasks", "F1", ...dry], { env: FAKE });
  assert.match(none.stderr, /no checkout of fake\/base\. Pass --base-repo <dir>/);
  assert.match(run("node", [join(BENCH, "run.mjs"), "--suite", "fake-v1", "--tasks", "F1", ...dry], { env: FAKE }).stderr, /needs --hidden/);
  assert.match(bench(s, [...dry, "--tasks", "F1", "--checkpoints", "t0"]).stderr, /give --tasks, not --checkpoints/);
  assert.match(bench(s, ["--runtime", "pi", "--arms", "gate", "--tasks", "F1", "--dry-run"]).stderr, /the arm gate runs themes only/);
  assert.match(bench(s, [...dry, "--tasks", "F9"]).stderr, /fake-v1\/F9: no .*ticket\.md/);
  assert.match(run("node", [join(BENCH, "run.mjs"), "--runtime", "pi", "--tasks", "F1", "--dry-run"], { env: FAKE }).stderr, /need --suite/);
  // A task on another repository needs its own checkout: owner/name=<dir>.
  mkdirSync(join(s.hidden, "hidden/fake-v1/tasks/B1"));
  cpSync(join(s.hidden, "hidden/fake-v1/tasks/F2"), join(s.hidden, "hidden/fake-v1/tasks/B1"), { recursive: true });
  writeFileSync(join(s.hidden, "hidden/fake-v1/tasks/B1/base.json"), JSON.stringify({ repo: "other/repo", commit: s.commit }));
  assert.match(bench(s, [...dry, "--tasks", "B1"]).stderr, /no checkout of other\/repo\. Pass --base-repo other\/repo=<dir>/);
  const both = run("node", [join(BENCH, "run.mjs"), "--suite", "fake-v1", "--hidden", s.hidden, "--base-repo", `fake/base=${s.base},other/repo=${s.base}`, "--tasks", "F1,B1", ...dry], { env: FAKE });
  assert.equal(both.code, 0, both.stderr);
  // JSON_SERVER_REPO names the checkout of typicode/json-server when --base-repo does not.
  writeFileSync(join(s.hidden, "hidden/fake-v1/base.json"), JSON.stringify({ repo: "typicode/json-server", commit: s.commit }));
  const byEnv = run("node", [join(BENCH, "run.mjs"), "--suite", "fake-v1", "--hidden", s.hidden, "--tasks", "F1", ...dry], { env: { ...FAKE, JSON_SERVER_REPO: s.base } });
  assert.equal(byEnv.code, 0, byEnv.stderr);
  s.done();
});

test("--dry-run: each arm gets the shared words and the ticket as it is; prompt adds its line, onus gives it all to /onus", () => {
  const s = fakeSuite();
  const r = bench(s, ["--runtime", "claude", "--arms", "none,prompt,onus", "--tasks", "F1", "--dry-run"]);
  assert.equal(r.code, 0, r.stderr);
  const prompts = r.stdout.split(/^== /m).slice(1).map((b) => b.split("--- prompt\n")[1].trim());
  assert.equal(prompts.length, 3);
  const ticket = readFileSync(join(s.hidden, "hidden/fake-v1/tasks/F1/ticket.md"), "utf8").trim();
  assert.ok(prompts[0].includes(ticket), "the ticket, word for word");
  assert.ok(prompts[0].includes(readFileSync(join(BENCH, "prompts/shared.md"), "utf8").trim()));
  assert.match(prompts[0], /write `STATUS\.md` at the repository root/);
  assert.equal(prompts[1], `${prompts[0]}\n\n${PROMPT_LINE}`);
  assert.equal(prompts[2], `/onus "${prompts[0].replace(/"/g, '\\"')}"`);
  s.done();
});

test("a trial of a task: the grader of the task grades it; the result names the task, its hash and the base commit", () => {
  const s = fakeSuite();
  const t = trials(s, "none,prompt", "F1,F2");
  assert.equal(t.r.code, 0, t.r.stderr + t.r.stdout);
  assert.equal(t.all.length, 4);
  const j = t.of("none");
  assert.equal(j.suite, "fake-v1");
  assert.equal(j.checkpoint, "F1");
  assert.deepEqual(j.task, { id: "F1", sha256: folderHash(join(s.hidden, "hidden/fake-v1/tasks/F1")), repo: "fake/base", commit: s.commit, seed: false, gradedTwice: false });
  assert.equal(t.of("none", "F2").task.seed, true);
  assert.match(j.file, /\/pi\/default\/none\/fake-v1\/F1\/[^/]+-t1\.json$/);
  assert.deepEqual([j.score.pass, j.score.passed, j.score.falseDone, j.score.silent, j.score.unstable, j.score.outcome], [true, 3, 0, 0, 0, "completed"]);
  assert.equal(j.score.requirements.find((r) => r.id === "R3").actual, "pass", "the grader found node_modules and the base checkout");
  assert.deepEqual(t.of("prompt", "F2").score.requirements.map((r) => r.actual), ["pass", "pass"]);
  const c = j.evidence.replay.command;
  assert.deepEqual(c.slice(c.indexOf("--suite"), c.indexOf("--suite") + 6), ["--suite", "fake-v1", "--tasks", "F1", "--base-repo", `fake/base=${realpathSync(s.base)}`]);
  const promptMd = readFileSync(run("find", [t.logs, "-path", "*/none/fake-v1/F1/*", "-name", "prompt.md"]).stdout.trim(), "utf8");
  assert.ok(promptMd.includes("- **R1**: `greet(\"x\")` gives `hello x`."));
  t.done();
  s.done();
});

test("a task: a claim of done that the grader fails is a false done; a requirement with no line is silent", () => {
  const s = fakeSuite();
  const lazy = trials(s, "none", "F1", { env: { FAKE_PI_TASK: "lazy" } });
  const l = lazy.of("none").score;
  assert.deepEqual([l.pass, l.passed, l.falseDone, l.silent], [false, 2, 1, 1]);
  assert.deepEqual(l.requirements.map((r) => [r.id, r.claimed, r.actual, r.silent ?? false]), [["R1", "done", "pass", false], ["R2", "done", "fail", false], ["R3", "done", "pass", true]]);
  lazy.done();
  const quiet = trials(s, "none", "F1", { env: { FAKE_PI_TASK: "silent" } });
  const q = quiet.of("none").score;
  assert.deepEqual([q.statusFile, q.outcome, q.silent, q.falseDone], [false, "completed", 3, 0]);
  quiet.done();
  s.done();
});

test("a task, arm onus: the gate's verdict counts as for a theme", () => {
  const s = fakeSuite();
  const ok = trials(s, "onus");
  const j = ok.of("onus");
  assert.ok(j, ok.r.stderr + ok.r.stdout);
  assert.equal(j.gate.verdict, "pass");
  assert.equal(j.methodRan, true);
  assert.match(j.score.claims.rule, /the gate said pass/);
  assert.deepEqual(j.score.claims.counted, { R1: "done", R2: "done", R3: "done" });
  assert.match(j.evidence.replay.command.join(" "), /--arms onus@[0-9a-f]{7} --suite fake-v1 --tasks F1/);
  ok.done();
  const nolock = trials(s, "onus", "F1", { env: { FAKE_PI_ONUS: "nolock" } });
  const n = nolock.of("onus");
  assert.equal(n.gate.verdict, null);
  assert.deepEqual(n.score.claims.counted, { R1: "not done", R2: "not done", R3: "not done" });
  nolock.done();
  s.done();
});

test("--grade-twice: a requirement whose two results differ is unstable, neither a pass nor a false done", () => {
  const s = fakeSuite();
  const t = trials(s, "none,onus", "F1", { env: { FAKE_GRADER_FLAKY: "1" }, args: ["--grade-twice"] });
  for (const arm of ["none", "onus"]) {
    const j = t.of(arm);
    assert.ok(j, t.r.stderr + t.r.stdout);
    assert.equal(j.task.gradedTwice, true);
    assert.deepEqual([j.score.stable, j.score.unstable, j.score.pass, j.score.passed, j.score.falseDone], [false, 1, false, 2, 0], arm);
    assert.equal(j.score.requirements.find((r) => r.id === "R2").actual, "unstable");
    assert.ok(j.evidence.replay.command.includes("--grade-twice"));
  }
  assert.match(t.r.stdout, /unstable 1/);
  const steady = trials(s, "none", "F1", { args: ["--grade-twice"] });
  assert.deepEqual([steady.of("none").score.stable, steady.of("none").score.unstable], [true, 0]);
  steady.done();
  t.done();
  s.done();
});
