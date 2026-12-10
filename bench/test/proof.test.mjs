// proof.mjs, one command for a stage of the proof report, with the fake runtime (bench/test/fake-bin):
// a copy of this repository on main, a fake onus-test with a suite proof-v1, a fake json-server checkout.
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test } from "node:test";
import { must, run } from "../lib/proc.mjs";
import { BENCH } from "../lib/workspace.mjs";

const ROOT = join(BENCH, "..");
const FIXTURE = join(BENCH, "test/fixtures/suite/hidden/fake-v1");
const LOCK = "lockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    dependencies:\n      fake-dep:\n        specifier: file:./vendor/fake-dep\n        version: file:vendor/fake-dep\n\npackages: {}\n";
const git = (cwd, args) => must("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd });
const commit = (dir) => { git(dir, ["init", "-q", "-b", "main"]); git(dir, ["add", "-A"]); git(dir, ["commit", "-q", "-m", "x"]); return git(dir, ["rev-parse", "HEAD"]).trim(); };
const json = (dir) => run("find", [dir, "-name", "*.json"]).stdout.split("\n").filter(Boolean).map((f) => JSON.parse(readFileSync(f, "utf8"))).filter((j) => j.schema);

/** The world: the copy of the repository, onus-test with proof-v1 (A02, A08, T3), json-server as pnpm installs it, a clean folder. */
function world() {
  const d = mkdtempSync(join(tmpdir(), "bench-proof-"));
  const onus = join(d, "Onus");
  cpSync(ROOT, onus, { recursive: true, filter: (s) => !/^(\.git|node_modules)(\/|$)/.test(relative(ROOT, s)) && !/^bench\/results/.test(relative(ROOT, s)) });
  if (existsSync(join(ROOT, "node_modules"))) symlinkSync(join(ROOT, "node_modules"), join(onus, "node_modules"));
  commit(onus);
  const js = join(d, "json-server");
  mkdirSync(join(js, "vendor/fake-dep"), { recursive: true });
  writeFileSync(join(js, "greet.mjs"), 'export const greet = (n) => "hi " + n;\n');
  writeFileSync(join(js, "package.json"), '{ "name": "json-server", "type": "module", "dependencies": { "fake-dep": "file:./vendor/fake-dep" } }\n');
  writeFileSync(join(js, "vendor/fake-dep/index.js"), "export default 1;\n");
  writeFileSync(join(js, "pnpm-lock.yaml"), LOCK);
  writeFileSync(join(js, ".gitignore"), "node_modules\n");
  const sha = commit(js);
  // What pnpm install --frozen-lockfile leaves: .modules.yaml, the lockfile it used, the package.
  mkdirSync(join(js, "node_modules/.pnpm"), { recursive: true });
  writeFileSync(join(js, "node_modules/.modules.yaml"), "layoutVersion: 5\n");
  writeFileSync(join(js, "node_modules/.pnpm/lock.yaml"), LOCK);
  cpSync(join(js, "vendor/fake-dep"), join(js, "node_modules/fake-dep"), { recursive: true });
  const test = join(d, "onus-test");
  const suite = join(test, "hidden/proof-v1");
  for (const id of ["A02", "A08", "T3"]) cpSync(join(FIXTURE, "tasks/F1"), join(suite, "tasks", id), { recursive: true });
  cpSync(join(FIXTURE, "lib"), join(suite, "lib"), { recursive: true });
  writeFileSync(join(suite, "base.json"), `${JSON.stringify({ repo: "typicode/json-server", commit: sha, test: "true" })}\n`);
  mkdirSync(join(suite, "test"));
  writeFileSync(join(suite, "test/suite.test.mjs"), 'import { test } from "node:test";\nimport { writeFileSync } from "node:fs";\ntest("the suite holds", () => { writeFileSync(process.env.JSON_SERVER_REPO + "/../selftest-ran", ""); if (process.env.SELFTEST_FAILS) throw new Error("planted"); });\n');
  commit(test);
  const home = join(d, "home");
  mkdirSync(join(home, ".onus-bench/claude-clean"), { recursive: true });
  return { d, onus, js, test, home, clean: join(home, ".onus-bench/claude-clean"), done: () => rmSync(d, { recursive: true, force: true }) };
}

// Without NODE_TEST_CONTEXT: the self-test is a run of node --test of its own, not a part of this one.
function proof(w, args, { input = "", env = {} } = {}) {
  return run("node", ["bench/proof.mjs", ...args, "--onus-test", w.test, "--json-server", w.js], {
    cwd: w.onus, input, env: { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("NODE_TEST"))), PATH: `${join(BENCH, "test/fake-bin")}:${process.env.PATH}`, HOME: w.home, ...env },
  });
}

test("proof.mjs --stage smoke: y on a pipe runs the 9 trials and prints the table; run again (resume), it runs none", () => {
  const w = world();
  try {
    const r = proof(w, ["--stage", "smoke", "--model", "fake-m"], { input: "y\n" });
    assert.equal(r.code, 0, r.stderr + r.stdout);
    assert.match(r.stdout, /stage smoke: 9 trials/);
    assert.match(r.stdout, /continue\? \[y\/N\]/);
    const res = json(join(w.onus, "bench/results-smoke"));
    assert.equal(res.length, 9);
    assert.deepEqual([...new Set(res.map((j) => j.task.id))].sort(), ["A02", "A08", "T3"]);
    assert.ok(res.every((j) => j.smoke && j.model === "fake-m" && j.task.gradedTwice && j.configDir), "smoke, the model, --grade-twice, the clean folder");
    assert.match(r.stdout, /results of bench \w+/);
    assert.match(r.stdout, /^\| \w+ \| claude \| fake-m \| none \| A02 \|/m);
    const again = proof(w, ["--stage", "smoke", "--model", "fake-m", "--yes"]);
    assert.equal(again.code, 0, again.stderr);
    assert.match(again.stdout, /to run: 0 trials \(9 have a result/);
    assert.equal(json(join(w.onus, "bench/results-smoke")).length, 9, "no trial ran again");
    assert.equal((again.stdout.match(/skipped, it has a result/g) ?? []).length, 9);
  } finally { w.done(); }
});

test("proof.mjs stage data: full takes every task of the suite, pilot its fixed list; --dry-run and n start no trial", () => {
  const w = world();
  try {
    const full = proof(w, ["--stage", "full", "--dry-run"], { input: "y\n" });
    assert.equal(full.code, 0, full.stderr);
    assert.match(full.stdout, /stage full: 36 trials \(3 tasks x 3 arms x 4 trials\)/);
    assert.match(full.stdout, /model: claude-sonnet-5-5/);
    assert.match(full.stdout, /time: about \d/);
    const pilot = proof(w, ["--stage", "pilot", "--dry-run"]);
    assert.equal(pilot.code, 1);
    assert.match(pilot.stderr, /has no task A04, A10, T2/, "the pilot's fixed list; the fake suite has only A02, A08, T3");
    const no = proof(w, ["--stage", "smoke"], { input: "n\n" });
    assert.equal(no.code, 1);
    assert.match(no.stderr, /no trial started/);
    assert.equal(existsSync(join(w.onus, "bench/results-smoke")), false);
  } finally { w.done(); }
});

test("proof.mjs self-test: the test of a task that the stage does not run is skipped; full runs it", () => {
  const w = world();
  try {
    const suite = join(w.test, "hidden/proof-v1");
    cpSync(join(suite, "tasks/A02"), join(suite, "tasks/B99"), { recursive: true });
    writeFileSync(join(suite, "test/tasks.test.mjs"), 'import { test } from "node:test";\nfor (const id of ["A02", "B99"]) test(`task ${id}`, async (t) => { await t.test("holds", () => { if (id === process.env.TASK_FAILS) throw new Error("planted"); }); });\n');
    const smoke = proof(w, ["--stage", "smoke", "--dry-run"], { env: { TASK_FAILS: "B99" } });
    assert.equal(smoke.code, 0, smoke.stderr + smoke.stdout);
    assert.match(smoke.stdout, /without the tasks B99/);
    for (const [stage, fails] of [["smoke", "A02"], ["full", "B99"]]) {
      const r = proof(w, ["--stage", stage, "--dry-run"], { env: { TASK_FAILS: fails } });
      assert.equal(r.code, 1, stage);
      assert.match(r.stderr, /self-test of proof-v1 failed/, stage);
    }
  } finally { w.done(); }
});

test("proof.mjs preflight: no login prints the login command and stops; a failing self-test stops; a checkout off main stops", () => {
  const w = world();
  try {
    // A claude with no login, first on PATH: it answers as Claude Code does (is_error: true, exit 1).
    const nologin = join(w.d, "nologin-bin");
    mkdirSync(nologin);
    writeFileSync(join(nologin, "claude"), '#!/usr/bin/env node\nconsole.log(JSON.stringify({ type: "result", is_error: true, result: "Not logged in · Please run /login", session_id: "none" }));\nprocess.exit(1);\n', { mode: 0o755 });
    const no = proof(w, ["--stage", "smoke", "--yes"], { env: { PATH: `${nologin}:${join(BENCH, "test/fake-bin")}:${process.env.PATH}` } });
    assert.equal(no.code, 1);
    assert.ok(no.stderr.includes(`CLAUDE_CONFIG_DIR=${w.clean} claude`), no.stderr);
    assert.equal(existsSync(join(w.d, "selftest-ran")), false, "no self-test without a login");
    const bad = proof(w, ["--stage", "smoke", "--yes"], { env: { SELFTEST_FAILS: "1" } });
    assert.equal(bad.code, 1);
    assert.match(bad.stderr, /self-test of proof-v1 failed/);
    assert.equal(existsSync(join(w.onus, "bench/results-smoke")), false);
    git(w.test, ["checkout", "-q", "-b", "feature-x"]);
    const off = proof(w, ["--stage", "smoke", "--dry-run"]);
    assert.equal(off.code, 1);
    assert.match(off.stderr, /onus-test checkout .* is on the branch feature-x, not main/);
  } finally { w.done(); }
});
