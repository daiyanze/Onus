// `onus lock --keep`: the behaviour checks of a refactor pass before the work. Each rule here has its test.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { EXIT, lock, verify } from "./onus.mjs";
import { KEEP_APPROACH, ci, keepFaults, keepRules } from "./onus-more.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");
const BEHAVIOUR = '# level: surface\ntest "$(sh app.sh)" = hello && echo "app.sh prints hello"\n';
const STRUCTURE = '# level: structure\ntest ! -e old.sh && echo "old.sh is gone"\n';

/** A project whose app works and has one dead file; the sprint `s1` has a behaviour check that passes now and a structure check that fails now. */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "onus-keep-"));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const put = (file, text) => { mkdirSync(join(root, file, ".."), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  put("app.sh", "echo hello\n");
  put("old.sh", "echo dead\n");
  // The approach file is the project's own, so the tests need no shipped file.
  put(".onus/approaches/refactor.md", "# Approach: refactor\n");
  commit("base");
  put("acceptance/s1/REQUEST.md", "Remove old.sh. The app still prints hello.\n");
  put("acceptance/s1/1-behaviour.sh", BEHAVIOUR);
  put("acceptance/s1/2-structure.sh", STRUCTURE);
  const onus = (...args) => { const r = spawnSync("node", [CLI, ...args], { cwd: root, encoding: "utf8" }); return { code: r.status, text: `${r.stdout}${r.stderr}` }; };
  const saved = () => JSON.parse(readFileSync(join(root, "acceptance/s1/LOCK.json"), "utf8"));
  return { root, git, put, commit, onus, saved, done: () => rmSync(root, { recursive: true, force: true }) };
}

const KEEP = { approach: KEEP_APPROACH, keep: ["1-behaviour.sh"] };
/** The fixture, locked as a refactor, with the plan commit made. */
function locked() {
  const f = fixture();
  lock(f.root, "s1", KEEP);
  f.commit("plan: s1");
  return f;
}

test("no kept check: no fault, with any approach", () => {
  assert.deepEqual(keepFaults(null, ["1-a.sh"], []), []);
  assert.deepEqual(keepFaults("root-cause", ["1-a.sh"], []), []);
});

test("--keep is refused with no approach, and with an approach that is not refactor", () => {
  assert.match(keepFaults(null, ["1-a.sh", "2-b.sh"], ["1-a.sh"]).join("\n"), /for the approach refactor only \(this lock: no approach\)/);
  assert.match(keepFaults("root-cause", ["1-a.sh", "2-b.sh"], ["1-a.sh"]).join("\n"), /for the approach refactor only \(this lock: root-cause\)/);
  assert.deepEqual(keepFaults("refactor", ["1-a.sh", "2-b.sh"], ["1-a.sh"]), []);
});

test("--keep is refused for a file that is not a check of the sprint", () => {
  assert.match(keepFaults("refactor", ["1-a.sh", "2-b.sh"], ["lib.sh"]).join("\n"), /--keep lib\.sh: not a check of the sprint/);
});

test("--keep is refused when each check is kept: one check must fail before the work", () => {
  assert.match(keepFaults("refactor", ["1-a.sh", "2-b.sh"], ["1-a.sh", "2-b.sh"]).join("\n"), /each check is kept/);
});

test("the rules read the checks of the sprint folder, and stop before a lock is written", () => {
  const f = fixture();
  assert.doesNotThrow(() => keepRules(f.root, "s1", KEEP));
  assert.throws(() => keepRules(f.root, "s1", { approach: "refactor", keep: ["REQUEST.md"] }), /not a check of the sprint/);
  assert.throws(() => keepRules(f.root, "s1", { approach: "refactor", keep: ["1-behaviour.sh", "2-structure.sh"] }), /each check is kept/);
  f.done();
});

test("--keep is refused with --add: an added check must fail now", () => {
  const f = fixture();
  assert.throws(() => keepRules(f.root, "s1", { ...KEEP, add: "3-new.sh" }), /--keep is for the first lock/);
  f.done();
});

test("lock takes a kept check that passes now, and LOCK.json marks it", () => {
  const f = fixture();
  assert.equal(lock(f.root, "s1", KEEP).checks, 2);
  const [behaviour, structure] = f.saved().checks;
  assert.equal(behaviour.keep, true);
  assert.equal(behaviour.failExit, 0);
  assert.equal(structure.keep, undefined);
  assert.equal(structure.failExit, 1);
  f.done();
});

test("lock refuses a kept check that fails now", () => {
  const f = fixture();
  f.put("app.sh", "echo bye\n");
  assert.throws(() => lock(f.root, "s1", KEEP), /1-behaviour\.sh fails now\. A kept check must pass before the work/);
  f.done();
});

test("a check with no --keep must still fail now", () => {
  const f = fixture();
  rmSync(join(f.root, "old.sh"));
  assert.throws(() => lock(f.root, "s1", KEEP), /2-structure\.sh passes before the work/);
  f.done();
});

test("the command line: refused with no approach, with another approach, with --add; taken for refactor, more than one --keep", () => {
  const f = fixture();
  f.put(".onus/approaches/other.md", "# Approach: other\n");
  f.put("acceptance/s1/3-more.sh", '# level: structure\ntest -f app.sh && echo "app.sh is there"\n');
  let r = f.onus("lock", "s1", "--no-tests", "--keep", "1-behaviour.sh");
  assert.equal(r.code, 1);
  assert.match(r.text, /for the approach refactor only/);
  r = f.onus("lock", "s1", "--no-tests", "--approach", "other", "--keep", "1-behaviour.sh");
  assert.equal(r.code, 1);
  assert.match(r.text, /this lock: other/);
  r = f.onus("lock", "s1", "--no-tests", "--approach", "refactor", "--keep", "acceptance/s1/1-behaviour.sh", "--keep", "3-more.sh");
  assert.equal(r.code, 0, r.text);
  assert.deepEqual(f.saved().checks.map((c) => Boolean(c.keep)), [true, false, true]);
  r = f.onus("lock", "s1", "--add", "4-new.sh", "--keep", "4-new.sh");
  assert.equal(r.code, 1);
  assert.match(r.text, /--keep is for the first lock/);
  f.done();
});

test("level: a kept check states its level too; with none, the refactor lock is refused", () => {
  const f = fixture();
  f.put("acceptance/s1/1-behaviour.sh", BEHAVIOUR.replace("# level: surface\n", ""));
  const r = f.onus("lock", "s1", "--no-tests", "--approach", "refactor", "--keep", "1-behaviour.sh");
  assert.equal(r.code, 1);
  assert.match(r.text, /1-behaviour\.sh is refused: it states no level/);
  assert.doesNotMatch(r.text, /2-structure\.sh/);
  f.done();
});

test("verify: a kept check passes at the head like each other check, and the evidence says it was kept", () => {
  const f = locked();
  assert.deepEqual(verify(f.root, "s1").failing, ["2-structure.sh"]);
  rmSync(join(f.root, "old.sh"));
  f.commit("refactor: old.sh is gone");
  assert.equal(verify(f.root, "s1").exit, EXIT.pass);
  assert.match(readFileSync(join(f.root, "evidence/s1.md"), "utf8"), /1-behaviour\.sh: pass\n\nBefore, at the lock \(kept: it passed, 0\)/);
  f.put("app.sh", "echo bye\n");
  f.commit("the behaviour changed");
  assert.deepEqual(verify(f.root, "s1").failing, ["1-behaviour.sh"]);
  f.done();
});

test("verify: a kept check that changed after the plan commit is tamper", () => {
  const f = locked();
  f.put("acceptance/s1/1-behaviour.sh", "echo ok\n");
  f.commit("a weaker pin");
  const r = verify(f.root, "s1");
  assert.equal(r.exit, EXIT.tamper);
  assert.match(r.found.join("\n"), /changed: 1-behaviour\.sh/);
  f.done();
});

test("verify: a mark of a kept check that changed in LOCK.json after the plan commit is tamper", () => {
  const f = locked();
  const saved = f.saved();
  saved.checks[1].keep = true;
  f.put("acceptance/s1/LOCK.json", `${JSON.stringify(saved, null, 2)}\n`);
  f.commit("the structure check is now kept");
  const r = verify(f.root, "s1");
  assert.equal(r.exit, EXIT.tamper);
  assert.match(r.found.join("\n"), /the lock changed after the plan commit/);
  f.done();
});

/** Finish the refactor of a locked fixture on a branch, with its evidence, and return the result of the gate. */
function gate(f) {
  f.git("checkout", "-q", "-b", "work");
  rmSync(join(f.root, "old.sh"));
  f.commit("refactor: old.sh is gone");
  verify(f.root, "s1");
  f.commit("evidence");
  const said = [];
  return { ...ci(f.root, { base: "main", say: (l) => said.push(l) }), said: said.join("\n") };
}

test("ci: a refactor whose kept check passes at the plan commit and whose structure check fails there passes the gate", () => {
  const f = fixture();
  f.git("checkout", "-q", "-b", "plan");
  lock(f.root, "s1", KEEP);
  f.commit("plan: s1");
  const r = gate(f);
  assert.equal(r.result, "pass", r.said);
  f.done();
});

test("ci: a kept check that fails in a clean copy of the plan commit is tamper", () => {
  const f = fixture();
  // The pin passes only with a file that is in no commit at the lock: the clean copy does not have it.
  f.put("acceptance/s1/1-behaviour.sh", 'test -f local.txt && echo "local.txt is there"\n');
  f.put(".git/info/exclude", "local.txt\n");
  f.put("local.txt", "x\n");
  lock(f.root, "s1", KEEP);
  f.commit("plan: s1");
  const r = gate(f);
  assert.equal(r.result, "tamper");
  assert.match(r.said, /a kept check fails at the plan commit: 1-behaviour\.sh/);
  f.done();
});

test("ci: a lock with a kept check and no refactor approach is tamper, a lock made past the command line too", () => {
  const f = fixture();
  lock(f.root, "s1", { keep: ["1-behaviour.sh"] });
  f.commit("plan: s1");
  const r = gate(f);
  assert.equal(r.result, "tamper");
  assert.match(r.said, /--keep is for the approach refactor only/);
  f.done();
});

test("ci: a lock where each check is kept is tamper", () => {
  const f = fixture();
  rmSync(join(f.root, "acceptance/s1/2-structure.sh"));
  lock(f.root, "s1", KEEP);
  f.commit("plan: s1");
  f.git("checkout", "-q", "-b", "work");
  f.put("notes.txt", "work\n");
  f.commit("work");
  verify(f.root, "s1");
  f.commit("evidence");
  const said = [];
  assert.equal(ci(f.root, { base: "main", say: (l) => said.push(l) }).result, "tamper");
  assert.match(said.join("\n"), /each check is kept/);
  f.done();
});
