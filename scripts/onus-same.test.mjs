// The same state (plan revision 12, part B, items 3 and 4): a state that passed before runs no check and no test
// again; --fresh, a changed file, a gone evidence file, another lock and `onus ci` run all; the tamper rules run each
// time; the evidence has the state on a line of its own.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { EXIT, lock, verify } from "./onus.mjs";
import { SAME_STATE, ci, passedBefore, stateLine } from "./onus-more.mjs";

/** Sprint s1 locked with a check and a test command that count their runs in a folder outside the repository; the work done. */
function done() {
  const root = mkdtempSync(join(tmpdir(), "onus-same-"));
  const count = mkdtempSync(join(tmpdir(), "onus-count-"));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(join(root, file, ".."), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  const runs = (name) => (existsSync(join(count, name)) ? readFileSync(join(count, name), "utf8").split("\n").filter(Boolean).length : 0);
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "The app says hello.\n");
  put("acceptance/s1/1-hello.sh", `grep -q hello app.txt || exit 1; echo pass >> "${count}/checks"; echo "app.txt says hello"\n`);
  lock(root, "s1", { tests: `echo run >> "${count}/tests"` });
  commit("plan: s1");
  put("app.txt", "hello\n");
  commit("work");
  const clean = () => { rmSync(root, { recursive: true, force: true }); rmSync(count, { recursive: true, force: true }); };
  return { root, git, put, commit, runs, clean };
}

test("same state: the second verify runs no check and no test, gives pass with the note, and writes no file", () => {
  const f = done();
  const first = verify(f.root, "s1");
  assert.equal(first.exit, EXIT.pass);
  const evidence = readFileSync(join(f.root, "evidence/s1.md"), "utf8");
  const log = readFileSync(join(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl")), "utf8");
  const second = verify(f.root, "s1");
  assert.deepEqual([second.result, second.exit, second.note, second.rows], ["pass", EXIT.pass, SAME_STATE, null]);
  assert.deepEqual([f.runs("checks"), f.runs("tests")], [1, 2]); // the tests ran at the lock too
  assert.equal(readFileSync(join(f.root, "evidence/s1.md"), "utf8"), evidence);
  assert.equal(readFileSync(join(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl")), "utf8"), log);
  f.clean();
});

test("same state: --fresh, --require-evidence and onus ci run all", () => {
  const f = done();
  verify(f.root, "s1");
  assert.equal(verify(f.root, "s1", { fresh: true }).exit, EXIT.pass);
  assert.equal(f.runs("checks"), 2);
  f.commit("evidence");
  verify(f.root, "s1");
  assert.equal(f.runs("checks"), 2);
  assert.equal(verify(f.root, "s1", { requireEvidence: true }).exit, EXIT.pass);
  assert.equal(f.runs("checks"), 3);
  assert.equal(ci(f.root, { base: "main", say: () => {} }).result, "pass");
  assert.ok(f.runs("checks") >= 4, `onus ci ran the check: ${f.runs("checks")} runs`);
  f.clean();
});

test("same state: a changed file, a gone evidence file, an evidence file of another state, or a fail line runs the checks", () => {
  const f = done();
  verify(f.root, "s1");
  f.put("app.txt", "hello, world\n");
  verify(f.root, "s1");
  assert.equal(f.runs("checks"), 2);
  rmSync(join(f.root, "evidence/s1.md"));
  verify(f.root, "s1");
  assert.equal(f.runs("checks"), 3);
  const path = join(f.root, "evidence/s1.md");
  writeFileSync(path, readFileSync(path, "utf8").replace(/Work state \(git tree\): `\w+`/, stateLine("0".repeat(40))));
  verify(f.root, "s1");
  assert.equal(f.runs("checks"), 4);
  f.put("app.txt", "nothing\n");
  assert.equal(verify(f.root, "s1").exit, EXIT.fail);
  assert.equal(verify(f.root, "s1").exit, EXIT.fail);
  assert.equal(f.runs("tests"), 7); // one run at the lock
  f.clean();
});

test("same state: the lock id of the last log line must be the lock now; no state is never the same", () => {
  const f = done();
  const r = verify(f.root, "s1");
  const id = JSON.parse(readFileSync(join(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl")), "utf8").trim()).lock;
  assert.equal(passedBefore(f.root, "s1", { state: r.state, id }), true);
  assert.equal(passedBefore(f.root, "s1", { state: r.state, id: "000000000000" }), false);
  assert.equal(passedBefore(f.root, "s1", { state: null, id }), false);
  f.clean();
});

test("same state: the tamper rules run each time", () => {
  const f = done();
  verify(f.root, "s1");
  f.git("reset", "-q", "--soft", "main");
  f.git("commit", "-q", "-m", "all in one");
  const r = verify(f.root, "s1");
  assert.equal(r.exit, EXIT.tamper);
  assert.ok(r.found.includes("the plan commit holds work: app.txt"));
  assert.equal(f.runs("checks"), 1);
  f.clean();
});

test("the evidence has the state on a line of its own, after the result line and the line after it", () => {
  const f = done();
  const r = verify(f.root, "s1");
  const rows = readFileSync(join(f.root, "evidence/s1.md"), "utf8").split("\n");
  assert.match(rows[2], /^\*\*pass\*\* · 1 of 1 checks pass · head \w+ · plan \w+ · lock \w+$/);
  assert.equal(rows[5], stateLine(r.state));
  f.clean();
});

test("the command line: the second verify says the state passed before; --fresh runs the check", () => {
  const f = done();
  const cli = (...a) => execFileSync("node", [new URL("./onus.mjs", import.meta.url).pathname, "verify", "s1", ...a], { cwd: f.root, encoding: "utf8" });
  cli();
  assert.equal(cli().trim(), `verify: pass (${SAME_STATE}). Evidence: evidence/s1.md`);
  assert.match(cli("--fresh"), /^verify: pass, 1 of 1 checks pass/);
  assert.equal(f.runs("checks"), 2);
  f.clean();
});

test("run log: each line of verify holds the ms of each check and of the test command", () => {
  const f = done();
  verify(f.root, "s1");
  const [line] = readFileSync(join(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl")), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  assert.deepEqual(Object.keys(line.ms.checks), ["1-hello.sh"]);
  assert.ok(Number.isInteger(line.ms.checks["1-hello.sh"]) && line.ms.checks["1-hello.sh"] >= 0);
  assert.ok(Number.isInteger(line.ms.tests) && line.ms.tests >= 0);
  f.clean();
});

test("run log: an old pass line with no times is taken as it is; the same state runs no check, a change runs them", () => {
  const f = done();
  verify(f.root, "s1");
  const path = join(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl"));
  const old = readFileSync(path, "utf8").split("\n").filter(Boolean).map((l) => { const { ms, ...rest } = JSON.parse(l); return JSON.stringify(rest); }).join("\n") + "\n";
  writeFileSync(path, old);
  assert.equal(verify(f.root, "s1").note, SAME_STATE);
  assert.equal(f.runs("checks"), 1);
  assert.equal(readFileSync(path, "utf8"), old);
  f.put("app.txt", "hello again\n");
  f.commit("change");
  assert.equal(verify(f.root, "s1").exit, EXIT.pass);
  const lines = readFileSync(path, "utf8").split("\n").filter(Boolean);
  assert.equal(lines[0], old.trim());
  assert.equal(typeof JSON.parse(lines[1]).ms.checks["1-hello.sh"], "number");
  f.clean();
});
