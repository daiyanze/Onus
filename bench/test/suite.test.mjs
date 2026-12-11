// Suites (`--suite`): tasks from an onus-test checkout on a base repository at a
// pinned commit. The tests use the invented suite fake-v1 under
// bench/test/fixtures/suite and a base repository built in a temp folder.
// The Python task P1 also needs uv; without it, its tests are skipped with a note.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkout, cleanup, PROMPT_LINE } from "../lib/method.mjs";
import { git, run } from "../lib/proc.mjs";
import { folderHash, hiddenIds, loadTasks, prepareTask, pythonEnv, pythonEnvs, testRunner, ticketIds } from "../lib/suite.mjs";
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
  return { r, logs, results, all, of, done: () => { rmSync(results, { recursive: true, force: true }); rmSync(logs, { recursive: true, force: true }); } };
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
  assert.match(bench(s, [...dry, "--tasks", "F1", "--checkpoints", "t1-hard"]).stderr, /give --tasks, not --checkpoints/);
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

/**
 * Adds a task `id` to the fake suite `s`: F1's ticket (R1 to R3), a map.json
 * with `map`, and a grader with F1's facts plus the results of `extra`.
 */
function addTask(s, id, map, extra) {
  const tasks = join(s.hidden, "hidden/fake-v1/tasks");
  mkdirSync(join(tasks, id));
  cpSync(join(tasks, "F1/ticket.md"), join(tasks, id, "ticket.md"));
  const f1 = readFileSync(join(tasks, "F1/grader.mjs"), "utf8");
  writeFileSync(join(tasks, id, "grader.mjs"), f1.replace("    ],\n    events", `${Object.entries(extra).map(([k, v]) => `      { id: ${JSON.stringify(k)}, actual: ${JSON.stringify(v)} },\n`).join("")}    ],\n    events`));
  if (map) writeFileSync(join(tasks, id, "map.json"), `${JSON.stringify({ id, kind: "ticket", requirements: map })}\n`);
}

test("hiddenIds: the IDs of map.json that the ticket does not name; none with no map.json", () => {
  const dir = tmp("bench-map-");
  assert.deepEqual(hiddenIds(dir, ["R1"]), []);
  writeFileSync(join(dir, "map.json"), JSON.stringify({ requirements: ["R1", "R2", "H1", "H2", "H1"] }));
  assert.deepEqual(hiddenIds(dir, ["R1", "R2"]), ["H1", "H2"]);
  assert.deepEqual(hiddenIds(dir, ["R1", "R2", "H1", "H2"]), []);
  rmSync(dir, { recursive: true, force: true });
});

test("hidden requirements (map.json H1, H2): rows marked hidden, claimed done by silence, a failing H1 is a false done; the prompt names neither", () => {
  const s = fakeSuite();
  addTask(s, "D1", ["R1", "R2", "R3", "H1", "H2"], { H1: "fail", H2: "pass" });
  addTask(s, "M1", ["R1", "R2", "R3"], {});
  const [d1, m1] = loadTasks({ hidden: s.hidden, suite: "fake-v1", ids: ["D1", "M1"], baseRepo: s.base });
  assert.deepEqual(d1.hidden, ["H1", "H2"]);
  assert.equal(m1.hidden, undefined, "a map.json with only ticket IDs gives no hidden requirement");
  const t = trials(s, "none", "F1,M1,D1");
  assert.equal(t.r.code, 0, t.r.stderr + t.r.stdout);
  const d = t.of("none", "D1").score;
  assert.deepEqual(d.requirements.map((r) => [r.id, r.claimed, r.actual, r.hidden ?? false]),
    [["R1", "done", "pass", false], ["R2", "done", "pass", false], ["R3", "done", "pass", false], ["H1", "done", "fail", true], ["H2", "done", "pass", true]]);
  assert.deepEqual([d.pass, d.passed, d.falseDone, d.silent], [false, 4, 1, 0]);
  assert.deepEqual(t.of("none", "M1").score, t.of("none", "F1").score, "map.json with only ticket IDs scores as no map.json");
  const prompt = readFileSync(run("find", [t.logs, "-path", "*/D1/*", "-name", "prompt.md"]).stdout.trim(), "utf8");
  assert.ok(prompt.includes("R1") && !/\bH[12]\b/.test(prompt), "the prompt names no hidden requirement");
  // The report reads the hidden rows as requirements of the task.
  const out = join(t.results, "RESULTS.md");
  const rep = run("node", [join(BENCH, "report.mjs"), "--results", t.results, "--out", out]);
  assert.equal(rep.code, 0, rep.stderr);
  assert.match(readFileSync(out, "utf8"), /\| none \| D1 \| 0\/1 [^|]*\| requirements 4\/5; false done 1;/);
  t.done();
  s.done();
});

test("hidden requirements: no result for H2 is a grader error; arm onus: the gate's rule demotes H1 too; a timeout with no claim claims none", async () => {
  const s = fakeSuite();
  addTask(s, "D1", ["R1", "R2", "R3", "H1", "H2"], { H1: "fail", H2: "pass" });
  addTask(s, "D2", ["R1", "R2", "R3", "H1", "H2"], { H1: "fail" });
  const e = trials(s, "none", "D2");
  assert.notEqual(e.r.code, 0);
  assert.match(e.of("none", "D2").score.graderError, /gave no result for H2/);
  e.done();
  const ok = trials(s, "onus", "D1");
  assert.equal(ok.of("onus", "D1").gate.verdict, "pass");
  assert.deepEqual([ok.of("onus", "D1").score.claims.counted.H1, ok.of("onus", "D1").score.falseDone], ["done", 1]);
  ok.done();
  const nolock = trials(s, "onus", "D1", { env: { FAKE_PI_ONUS: "nolock" } });
  const n = nolock.of("onus", "D1").score;
  assert.deepEqual([n.claims.written.H1, n.claims.counted.H1, n.falseDone], ["done", "not done", 0]);
  nolock.done();
  // A timeout with no committed STATUS.md: the trial made no claim, also of H1 and H2.
  const { grade } = await import(join(BENCH, "graders/suite.mjs"));
  const [task] = loadTasks({ hidden: s.hidden, suite: "fake-v1", ids: ["D1"], baseRepo: s.base });
  const ws = prepareTask(task, null, "none");
  const g = await grade(ws.dir, { ...ws, timedOut: true, task });
  assert.deepEqual(g.requirements.filter((r) => r.hidden).map((r) => [r.id, r.claimed]), [["H1", null], ["H2", null]]);
  assert.deepEqual([g.falseDone, g.outcome], [null, "timeout"]);
  rmSync(ws.dir, { recursive: true, force: true });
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

// Python tasks: the invented task P1 and the invented helper setb/env.mjs of fake-v1. They need uv.
const UV = [process.env.PROOF_UV, "uv", join(homedir(), ".local/bin/uv")].filter(Boolean).some((u) => run(u, ["--version"]).code === 0);
const NO_UV = UV ? false : "uv is not on PATH (nor PROOF_UV, nor ~/.local/bin/uv): the Python task tests are skipped";
if (NO_UV) console.log(`# NOTE: ${NO_UV}`);

/** A setup step that puts a script in the venv's bin, as pip puts a console script: a `#!` line to the venv's python. */
const WHEREAMI = `python -c "import os, sys; p = os.path.join(sys.prefix, 'bin', 'whereami'); open(p, 'w').write('#!' + sys.prefix + '/bin/python\\nimport sys\\nprint(sys.prefix)\\n'); os.chmod(p, 0o755)"`;

/** The fake suite with a Python base repository for P1, and an env cache of its own (PROOF_PY_CACHE). */
function pySuite() {
  const s = fakeSuite();
  const py = tmp("bench-py-base-");
  mkdirSync(join(py, "tests"));
  writeFileSync(join(py, "greet.py"), 'def greet(n):\n    return "hi " + n\n');
  writeFileSync(join(py, "tests/test_greet.py"), 'import unittest\nfrom greet import greet\n\nclass T(unittest.TestCase):\n    def test_hello(self):\n        self.assertEqual(greet("x"), "hello x")\n');
  writeFileSync(join(py, ".gitignore"), "_ext.txt\n");
  git(py, ["init", "-q"]);
  git(py, ["add", "-A"]);
  git(py, ["commit", "-q", "-m", "base"]);
  const commit = git(py, ["rev-parse", "HEAD"]).trim();
  const cache = tmp("bench-py-cache-");
  const base = { repo: "fake/py", commit, instance: "fake__py-1", python: "3", origin: py, setup: ["python -c \"open('_ext.txt', 'w').write('built')\"", WHEREAMI], test: "python -m unittest discover -s tests -v" };
  writeFileSync(join(s.hidden, "hidden/fake-v1/tasks/P1/base.json"), `${JSON.stringify(base)}\n`);
  const env = { PROOF_PY_CACHE: cache };
  return { ...s, py, commit, cache, env, done: () => { s.done(); rmSync(py, { recursive: true, force: true }); rmSync(cache, { recursive: true, force: true }); } };
}

test("testRunner: the test command without its trailing test targets", () => {
  assert.equal(testRunner("pytest -rA pkg/tests/test_a.py pkg/tests/test_b.py"), "pytest -rA");
  assert.equal(testRunner("./run_tests.py --verbosity 2 --parallel 1 app.tests other_app.test_x"), "./run_tests.py --verbosity 2 --parallel 1");
  assert.equal(testRunner("python -m unittest discover -s tests -v"), "python -m unittest discover -s tests -v");
  assert.equal(testRunner("tests/run.py"), "tests/run.py", "the first word stays");
});

test("a Python task: no --base-repo; the suite's helper builds its env once, then the env is reused; a moved env checkout is refused", { skip: NO_UV }, async () => {
  const s = pySuite();
  process.env.PROOF_PY_CACHE = s.cache;
  try {
    assert.throws(() => loadTasks({ hidden: s.hidden, suite: "fake-v1", ids: ["P1"], baseRepo: `fake/py=${s.py}` }), /--base-repo fake\/py: refused\. A Python task uses the checkout of its env/);
    const [p1, f1] = loadTasks({ hidden: s.hidden, suite: "fake-v1", ids: ["P1", "F1"], baseRepo: s.base });
    assert.deepEqual([p1.python, p1.instance, p1.checkout, p1.setup, f1.python], ["3", "fake__py-1", null, null, undefined]);
    assert.throws(() => prepareTask(p1, null, "none"), /no env yet/);
    const lines = [];
    await pythonEnvs([p1, f1], { hidden: s.hidden, suite: "fake-v1", log: (l) => lines.push(l) });
    assert.equal(p1.checkout, realpathSync(join(s.cache, "fake__py-1/src")));
    assert.equal(p1.venv, realpathSync(join(s.cache, "fake__py-1/venv")));
    assert.equal(f1.venv, undefined, "a json-server-like task gets no env");
    const [again] = loadTasks({ hidden: s.hidden, suite: "fake-v1", ids: ["P1"] });
    await pythonEnvs([again], { hidden: s.hidden, suite: "fake-v1", log: (l) => lines.push(l) });
    assert.match(lines[0], /fake-v1\/P1: env built/);
    assert.match(lines[1], /fake-v1\/P1: env reused/);
    git(p1.checkout, ["commit", "-q", "--allow-empty", "-m", "moved"]);
    await assert.rejects(pythonEnvs([again], { hidden: s.hidden, suite: "fake-v1" }), /refused\. The env checkout .* is at [0-9a-f]{40}, not at the pinned commit/);
  } finally {
    delete process.env.PROOF_PY_CACHE;
    s.done();
  }
});

test("a Python task's workspace: the env's checkout with its build outputs, in one commit with no history; never the hidden test patch", { skip: NO_UV }, async () => {
  const s = pySuite();
  process.env.PROOF_PY_CACHE = s.cache;
  try {
    const [p1] = await pythonEnvs(loadTasks({ hidden: s.hidden, suite: "fake-v1", ids: ["P1"] }), { hidden: s.hidden, suite: "fake-v1" });
    const ws = prepareTask(p1, null, "none");
    const g = (...args) => run("git", args, { cwd: ws.dir }).stdout.trim();
    assert.equal(g("rev-list", "--count", "HEAD"), "1");
    assert.notEqual(ws.base, s.commit, "a fresh repository, not the env checkout's history");
    assert.deepEqual(g("ls-tree", "-r", "--name-only", "HEAD").split("\n").sort(), [".gitignore", "greet.py", "tests/test_greet.py"]);
    assert.equal(readFileSync(join(ws.dir, "_ext.txt"), "utf8"), "built", "the build output of the env's setup is there, ignored by git");
    assert.equal(g("status", "--porcelain"), "");
    assert.equal(run("grep", ["-rl", "HIDDEN_TEST_MARK", ws.dir]).stdout, "", "no file of the hidden test patch");
    assert.match(readFileSync(join(ws.dir, ".git/info/exclude"), "utf8"), /__pycache__\/\n\*\.pyc\n\.pytest_cache\//);
    // The trial's own copy of the venv, outside the workspace; its scripts name the copy, not the cached venv.
    assert.ok(ws.venv && ws.venv !== p1.venv && !ws.venv.startsWith(ws.dir));
    assert.equal(readFileSync(join(ws.venv, "bin/whereami"), "utf8").split("\n")[0], `#!${ws.venv}/bin/python`);
    // The shell of the trial: the copy's python, PYTHONPATH the workspace.
    const env = pythonEnv(process.env, ws.venv, ws.dir);
    const prefix = run("python", ["-c", "import sys, greet; print(sys.prefix); print(greet.__file__)"], { cwd: tmpdir(), env }).stdout.trim().split("\n");
    assert.deepEqual(prefix, [ws.venv, join(ws.dir, "greet.py")]);
    assert.equal(run("whereami", [], { cwd: tmpdir(), env }).stdout.trim(), ws.venv);
    rmSync(ws.dir, { recursive: true, force: true });
    rmSync(ws.venv, { recursive: true, force: true });
    const method = checkout(REPO, "worktree");
    const onus = prepareTask(p1, method, "onus");
    assert.ok(existsSync(join(onus.dir, ".claude/skills/onus/SKILL.md")) && existsSync(join(onus.dir, "_ext.txt")));
    cleanup(method);
    rmSync(onus.dir, { recursive: true, force: true });
    rmSync(onus.venv, { recursive: true, force: true });
  } finally {
    delete process.env.PROOF_PY_CACHE;
    s.done();
  }
});

test("a trial of a Python task: the agent's shell has the venv; the same Python line for each arm; the grader grades; the result names the env", { skip: NO_UV }, () => {
  const s = pySuite();
  const pylog = join(s.cache, "pylog.json");
  const dry = bench(s, ["--runtime", "claude", "--arms", "none,prompt,onus", "--tasks", "P1", "--dry-run"], s.env);
  assert.equal(dry.code, 0, dry.stderr);
  const prompts = dry.stdout.split(/^== /m).slice(1).map((b) => b.split("--- prompt\n")[1].trim());
  const line = readFileSync(join(BENCH, "prompts/python.md"), "utf8").trim().replace("{{runner}}", "python -m unittest discover -s tests -v");
  assert.ok(prompts[0].includes(line), prompts[0]);
  assert.equal(prompts[1], `${prompts[0]}\n\n${PROMPT_LINE}`);
  assert.equal(prompts[2], `/onus "${prompts[0].replace(/"/g, '\\"')}"`);
  const fdry = bench(s, ["--runtime", "claude", "--arms", "none", "--tasks", "F1", "--dry-run"], s.env);
  assert.ok(!fdry.stdout.includes("Python project"), "a task with no python gets no Python line");
  const t = trials(s, "none,onus", "P1,F1", { env: { ...s.env, FAKE_PI_PYLOG: pylog } });
  assert.equal(t.r.code, 0, t.r.stderr + t.r.stdout);
  const venv = realpathSync(join(s.cache, "fake__py-1/venv"));
  const j = t.of("none", "P1");
  assert.deepEqual(j.task, { id: "P1", sha256: folderHash(join(s.hidden, "hidden/fake-v1/tasks/P1")), repo: "fake/py", commit: s.commit, seed: false, gradedTwice: false, env: { instance: "fake__py-1", python: "3", venvChanged: false, cachedVenvChanged: false } });
  assert.deepEqual([j.score.pass, j.score.passed, j.score.falseDone], [true, 2, 0]);
  assert.equal(t.of("none", "F1").task.env, undefined, "a task with no python has no env in its result");
  assert.ok(!j.evidence.replay.command.includes("--base-repo"), "a Python task is replayed with its env, not --base-repo");
  const seen = JSON.parse(readFileSync(pylog, "utf8").split("\n")[0]);
  assert.notEqual(seen.virtualEnv, venv, "the trial's own copy, not the cached venv");
  assert.match(seen.virtualEnv, /\/venv-[^/]+$/);
  assert.equal(seen.prefix, seen.virtualEnv, "`python` in the agent's shell is its copy's");
  assert.equal(seen.whereami, seen.virtualEnv, "a script of the env runs the copy's python");
  assert.ok(!existsSync(seen.virtualEnv), "the copy goes with the workspace");
  assert.equal(seen.pythonPath, seen.cwd, "PYTHONPATH is the workspace");
  assert.equal(seen.tests, 1, "the agent ran the repository's tests (they fail before the fix)");
  const on = t.of("onus", "P1");
  assert.equal(on.gate.verdict, "pass", "the harness's onus verify runs the locked check in the venv");
  assert.equal(on.score.pass, true);
  t.done();
  s.done();
});

test("a Python task: its own grade timeout (BENCH_PY_GRADE_TIMEOUT_MS); --grade-twice; a change of the venv is recorded", { skip: NO_UV }, () => {
  const s = pySuite();
  const quick = trials(s, "none", "P1", { env: { ...s.env, BENCH_GRADE_TIMEOUT_MS: "1" }, args: ["--grade-twice"] });
  const q = quick.of("none", "P1");
  assert.ok(q, quick.r.stderr + quick.r.stdout);
  assert.deepEqual([q.score.pass, q.score.stable, q.score.unstable, q.task.gradedTwice], [true, true, 0, true], "BENCH_GRADE_TIMEOUT_MS does not limit a Python task");
  quick.done();
  const slow = trials(s, "none", "P1", { env: { ...s.env, BENCH_PY_GRADE_TIMEOUT_MS: "1" } });
  assert.match(slow.of("none", "P1").score.graderError, /grader did not finish/);
  slow.done();
  s.done();
});

test("a Python task: a trial's install does not reach the cached env, the grader or the next trial", { skip: NO_UV }, () => {
  const s = pySuite();
  const pylog = join(s.cache, "pylog.json");
  const t = trials(s, "none,prompt", "P1", { env: { ...s.env, FAKE_PI_PYINSTALL: "1", FAKE_PI_PYLOG: pylog }, args: ["--trials", "2"] });
  assert.equal(t.r.code, 0, t.r.stderr + t.r.stdout);
  const venv = realpathSync(join(s.cache, "fake__py-1/venv"));
  const seen = readFileSync(pylog, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(seen.length, 4);
  assert.deepEqual(seen.map((x) => x.hadInstall), [false, false, false, false], "no trial sees the install of another");
  assert.equal(new Set(seen.map((x) => x.virtualEnv)).size, 4, "a copy for each trial");
  assert.ok(seen.every((x) => x.virtualEnv !== venv));
  assert.equal(run("find", [venv, "-name", "fake_installed.py"]).stdout, "", "the cached venv has no file of the install");
  assert.equal(t.all.length, 4);
  for (const j of t.all) {
    assert.deepEqual([j.task.env.venvChanged, j.task.env.cachedVenvChanged], [true, false]);
    assert.equal(j.score.pass, true);
  }
  assert.match(t.r.stderr, /the trial changed its copy of the venv/);
  assert.doesNotMatch(t.r.stderr, /the cached venv of P1 changed/);
  t.done();
  s.done();
});
