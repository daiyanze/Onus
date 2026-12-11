// `onus ci` reads acceptance/RETIRED.md: a locked check whose path is on a line `- acceptance/<sprint>/<file>:` runs
// at no step of `onus ci` (not at the head, not in the plan proof) and is not a failure; one line names the checks it
// skipped. Each other check runs as before; with no RETIRED.md, `onus ci` is as before.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { lock, verify } from "./onus.mjs";
import { ci, retiredChecks } from "./onus-more.mjs";

function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-retired-")));
  const marks = realpathSync(mkdtempSync(join(tmpdir(), "onus-retired-marks-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  const check = (name, file, word) => `touch "${marks}/${name}.$$"\ngrep -q ${word} ${file} && echo "${file} says ${word}"\n`;
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("a.txt", "nothing yet\n");
  put("c.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put("acceptance/s1/1-hello.sh", check("1-hello", "a.txt", "hello"));
  put("acceptance/s1/2-keep.sh", check("2-keep", "c.txt", "keep"));
  lock(root, "s1");
  commit("plan: s1");
  put("a.txt", "hello\n");
  put("c.txt", "keep\n");
  commit("work");
  assert.equal(verify(root, "s1").result, "pass");
  commit("evidence: s1");
  const gate = () => {
    for (const m of readdirSync(marks)) rmSync(join(marks, m));
    const out = [];
    const r = ci(root, { base: "main", say: (l) => out.push(l) });
    return { ...r, out: out.join("\n"), ran: [...new Set(readdirSync(marks).map((m) => m.split(".")[0]))].sort() };
  };
  const done = () => { rmSync(root, { recursive: true, force: true }); rmSync(marks, { recursive: true, force: true }); };
  return { root, put, commit, gate, done };
}

test("retiredChecks reads only the lines `- acceptance/<sprint>/<file>:` of a locked check of the sprint", () => {
  const f = fixture();
  try {
    assert.deepEqual(retiredChecks(f.root, "s1"), [], "no RETIRED.md: no retired check");
    f.put("acceptance/RETIRED.md", [
      "# Retired checks", "",
      "Prose that names acceptance/s1/1-hello.sh: it is not a line of the list.",
      "- acceptance/s1/1-hello.sh is not retired: no colon after the path.",
      "- acceptance/s9/1-hello.sh: the same name in another sprint.",
      "- acceptance/s1/9-gone.sh: not a check of the lock.",
      "- acceptance/s1/2-keep.sh: held for its own PR alone.", "",
    ].join("\n"));
    assert.deepEqual(retiredChecks(f.root, "s1"), ["2-keep.sh"]);
    assert.deepEqual(retiredChecks(f.root, "s9"), [], "a sprint with no lock has no retired check");
  } finally { f.done(); }
});

test("onus ci: a retired check runs at no step, is not a failure, and one line names it (RETIRED.md)", () => {
  const f = fixture();
  try {
    f.put("c.txt", "gone\n");
    f.commit("later work breaks 2-keep.sh");
    const before = f.gate();
    assert.equal(before.result, "fail", before.out);
    assert.match(before.out, /FAIL 2-keep\.sh/);
    assert.doesNotMatch(before.out, /retired/);
    f.put("acceptance/RETIRED.md", "- acceptance/s1/2-keep.sh: held for its own PR alone.\n");
    f.commit("retired checks");
    const r = f.gate();
    assert.equal(r.result, "pass", r.out);
    assert.deepEqual(r.ran, ["1-hello"], "2-keep.sh runs neither at the head nor in the plan proof");
    assert.doesNotMatch(r.out, /FAIL/);
    assert.match(r.out, /^ {2}retired, not run \(acceptance\/RETIRED\.md\): acceptance\/s1\/2-keep\.sh$/m);
  } finally { f.done(); }
});

test("onus ci: a check that is not on such a line of RETIRED.md runs and fails as before", () => {
  const f = fixture();
  try {
    f.put("a.txt", "bye\n");
    f.put("c.txt", "gone\n");
    f.put("acceptance/RETIRED.md", "Prose: acceptance/s1/1-hello.sh.\n- acceptance/s1/2-keep.sh: held for its own PR alone.\n");
    f.commit("later work breaks both; 2-keep.sh retired");
    const r = f.gate();
    assert.equal(r.result, "fail", r.out);
    assert.deepEqual(r.ran, ["1-hello"]);
    assert.match(r.out, /FAIL 1-hello\.sh/);
    assert.doesNotMatch(r.out, /FAIL 2-keep\.sh/);
    assert.doesNotMatch(r.out, /retired.*1-hello/);
  } finally { f.done(); }
});

test("retiredChecks: a line `- acceptance/<sprint>/:` retires each locked check of the sprint, and no other line does", () => {
  const f = fixture();
  try {
    f.put("acceptance/RETIRED.md", "- acceptance/s10/: another sprint.\n- acceptance/s1/ has no colon.\nProse: acceptance/s1/: not a line of the list.\n");
    assert.deepEqual(retiredChecks(f.root, "s1"), []);
    f.put("acceptance/RETIRED.md", "- acceptance/s1/: the whole sprint.\n");
    assert.deepEqual(retiredChecks(f.root, "s1"), ["1-hello.sh", "2-keep.sh"]);
  } finally { f.done(); }
});

test("onus ci: with the sprint line, no check of the sprint runs, and one line names each as retired", () => {
  const f = fixture();
  try {
    f.put("a.txt", "bye\n");
    f.put("c.txt", "gone\n");
    f.put("acceptance/RETIRED.md", "- acceptance/s1/: the whole sprint.\n");
    f.commit("later work breaks both; the sprint is retired");
    const r = f.gate();
    assert.equal(r.result, "pass", r.out);
    assert.deepEqual(r.ran, []);
    assert.match(r.out, /^ {2}retired, not run \(acceptance\/RETIRED\.md\): acceptance\/s1\/1-hello\.sh, acceptance\/s1\/2-keep\.sh$/m);
  } finally { f.done(); }
});
