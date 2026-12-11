// The base of `onus ci` (plan, revision 12, part B, item 8): the base goes to `onus verify` for a pull request
// that touches one sprint; "work before the plan commit" says nothing when the plan commit is in the base, and
// a file counts only when its content before the plan commit is not its content at the base.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { lock, verify } from "./onus.mjs";
import { ci, earlyWork } from "./onus-more.mjs";

const says = (file, word) => `grep -q ${word} ${file} && echo "${file} says ${word}"\n`;

function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-base-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); return git("rev-parse", "HEAD"); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  for (const f of ["a.txt", "b.txt", "c.txt"]) put(f, "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  /** Plan, work and evidence of one sprint; returns its plan commit. */
  const sprint = (name, file, word) => {
    put(`acceptance/${name}/REQUEST.md`, `Sprint ${name}.\n`);
    put(`acceptance/${name}/1-check.sh`, says(file, word));
    lock(root, name);
    const plan = commit(`plan: ${name}`);
    put(file, `${word}\n`);
    commit(`work: ${name}`);
    assert.equal(verify(root, name).result, "pass");
    commit(`evidence: ${name}`);
    return plan;
  };
  const gate = () => { const out = []; const r = ci(root, { base: "main", say: (l) => out.push(l) }); return { ...r, out: out.join("\n") }; };
  return { root, git, put, commit, sprint, gate, done: () => rmSync(root, { recursive: true, force: true }) };
}

test("earlyWork names a file changed before the plan commit, and nothing once the plan commit is in the base", () => {
  const f = fixture();
  try {
    f.put("b.txt", "early\n");
    f.commit("early work");
    const plan = f.sprint("s1", "a.txt", "hello");
    assert.deepEqual(earlyWork(f.root, "main", plan), ["work before the plan commit: b.txt"]);
    assert.deepEqual(earlyWork(f.root, "nowhere", plan), ["no common commit with nowhere"]);
    f.git("branch", "-f", "main", plan);
    assert.deepEqual(earlyWork(f.root, "main", plan), []);
  } finally { f.done(); }
});

test("earlyWork skips a file whose content before the plan commit is its content at the base (a squashed sprint)", () => {
  const f = fixture();
  try {
    f.put("b.txt", "zero\n");
    f.put("c.txt", "early\n");
    f.commit("earlier sprint");
    const plan = f.sprint("s1", "a.txt", "hello");
    f.git("checkout", "-q", "main");
    f.put("b.txt", "zero\n");
    f.commit("earlier sprint, squashed (b.txt only)");
    f.git("checkout", "-q", "work");
    assert.deepEqual(earlyWork(f.root, "main", plan), ["work before the plan commit: c.txt"]);
  } finally { f.done(); }
});

test("onus ci gives the base to verify for one sprint, and not for two", () => {
  const f = fixture();
  try {
    f.put("b.txt", "early\n");
    f.commit("early work");
    f.sprint("s1", "a.txt", "hello");
    const one = f.gate();
    assert.equal(one.result, "tamper");
    assert.match(one.out, /tamper: work before the plan commit: b\.txt/);
    f.sprint("s2", "c.txt", "bye");
    const two = f.gate();
    assert.equal(two.result, "pass", two.out);
    assert.doesNotMatch(two.out, /work before the plan commit/);
  } finally { f.done(); }
});

// A test mark in a fixture's test file; built from parts, so this file holds no mark of its own.
const marked = (mark) => `import test from "node:test";\ntest.${mark}("t", () => {});\n`;

/** On main: delete tests/old.test.mjs and add a test mark to tests/y.test.mjs; then `work` merges `main`. */
function mergeBaseChange(f) {
  f.git("checkout", "-q", "main");
  f.git("rm", "-q", "tests/old.test.mjs");
  f.put("tests/y.test.mjs", marked("sk" + "ip"));
  f.commit("bench-cut");
  f.git("checkout", "-q", "work");
  f.git("merge", "-q", "--no-edit", "main");
}

function withTests(f) {
  for (const t of ["old", "x", "y", "z"]) f.put(`tests/${t}.test.mjs`, 'import test from "node:test";\ntest("t", () => {});\n');
  f.commit("tests");
  f.git("checkout", "-q", "main");
  f.git("merge", "-q", "--ff-only", "work");
  f.git("checkout", "-q", "work");
}

test("a test file deleted or marked by a merge of the base is not tamper with a base, for one sprint or two; without a base it is", () => {
  const f = fixture();
  try {
    withTests(f);
    f.sprint("s1", "a.txt", "hello");
    f.sprint("s2", "c.txt", "bye");
    mergeBaseChange(f);
    const plain = verify(f.root, "s1", { write: false, fresh: true });
    assert.equal(plain.result, "tamper");
    assert.ok(plain.found.includes("test file deleted: tests/old.test.mjs"), plain.found.join("; "));
    assert.ok(plain.found.some((l) => l.startsWith("test mark added: tests/y.test.mjs")), plain.found.join("; "));
    assert.deepEqual(verify(f.root, "s1", { base: "main", write: false, fresh: true }).found, []);
    const gate = f.gate();
    assert.equal(gate.result, "pass", gate.out);
    assert.doesNotMatch(gate.out, /tamper/);
  } finally { f.done(); }
});

test("a test file that the sprint deleted or marked, while the base does not hold that change, stays tamper after a merge of the base", () => {
  const f = fixture();
  try {
    withTests(f);
    f.sprint("s1", "a.txt", "hello");
    f.git("rm", "-q", "tests/x.test.mjs");
    f.put("tests/z.test.mjs", marked("on" + "ly"));
    f.commit("own change");
    mergeBaseChange(f);
    const found = verify(f.root, "s1", { base: "main", write: false, fresh: true }).found;
    assert.ok(found.includes("test file deleted: tests/x.test.mjs"), found.join("; "));
    assert.ok(found.some((l) => l.startsWith("test mark added: tests/z.test.mjs")), found.join("; "));
    assert.ok(!found.some((l) => /tests\/(old|y)\.test/.test(l)), found.join("; "));
    assert.equal(f.gate().result, "tamper");
  } finally { f.done(); }
});
