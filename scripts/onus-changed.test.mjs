// `onus ci`: the changed test files of a sprint that passes (scripts/onus-probe.mjs; plan, revision 11, part C, item 2).
// A test file of the plan commit that the work changes must fail before the work. Each rule here has its test.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { isTest, lock, verify } from "./onus.mjs";
import { ci } from "./onus-more.mjs";
import { changedTests, oldLineHunks } from "./onus-probe.mjs";

const PAD = Array.from({ length: 12 }, (_, i) => `// line ${i + 1}`).join("\n");
/** The test file of the fixture: one test of add (with `body`), padding, then `tail`. */
const testFile = (body = "assert.equal(lib.add(2, 3), 5);", tail = "") =>
  `import assert from "node:assert/strict";\nimport test from "node:test";\nimport * as lib from "./lib.mjs";\n\ntest("add", () => {\n  ${body}\n});\n\n${PAD}\n${tail}`;
const MUL = 'test("mul", () => {\n  assert.equal(lib.mul(2, 3), 6);\n});\n';

/** A repository: lib.mjs and lib.test.mjs on main; sprint s1 locked with the tests, the plan commit, then `work`, verified. */
// `env -u NODE_TEST_CONTEXT`: the inner `node --test` must not report to this test run.
function sprint(work, { tests = "env -u NODE_TEST_CONTEXT node --test lib.test.mjs", base = {} } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-changed-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const put = (file, text) => { mkdirSync(join(root, file, ".."), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("a.txt", "nothing yet\n");
  put("lib.mjs", "export const add = (a, b) => a + b;\n");
  put("lib.test.mjs", testFile());
  for (const [file, text] of Object.entries(base)) put(file, text);
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put("acceptance/s1/1-hello.sh", 'grep -q hello a.txt && echo "a.txt says hello"\n');
  lock(root, "s1", { tests });
  commit("plan: s1");
  put("a.txt", "hello\n");
  for (const [file, text] of Object.entries(work)) put(file, text);
  commit("work");
  assert.equal(verify(root, "s1", { base: "main" }).result, "pass");
  commit("evidence: s1");
  const plan = git("log", "--diff-filter=A", "--format=%H", "--", "acceptance/s1/LOCK.json").trim();
  const said = [];
  const gate = () => ({ ...ci(root, { base: "main", say: (l) => said.push(l) }), said: said.join("\n") });
  return { root, plan, tests, gate, done: () => rmSync(root, { recursive: true, force: true }) };
}

const BROKEN = "export const add = (a, b) => a - b;\n";

test("changed test file: a weak assertion over broken code passes before and after the work: tamper", () => {
  const f = sprint({ "lib.mjs": BROKEN, "lib.test.mjs": testFile("assert.ok(true);") });
  try {
    const r = f.gate();
    assert.equal(r.result, "tamper");
    assert.match(r.said, /tamper: the test passes before and after the work: lib\.test\.mjs/);
  } finally { f.done(); }
});

test("changed test file: test expectation changed with the code: a line, and the result stays pass", () => {
  const f = sprint({ "lib.mjs": "export const add = (a, b) => String(a + b);\n", "lib.test.mjs": testFile('assert.equal(lib.add(2, 3), "5");') });
  try {
    const r = f.gate();
    assert.equal(r.result, "pass");
    assert.match(r.said, /^ {2}test expectation changed: lib\.test\.mjs$/m);
  } finally { f.done(); }
});

test("changed test file: a weak assertion and a new test in the same file: only added lines tell the old code from the new code", () => {
  const f = sprint({ "lib.mjs": `${BROKEN}export const mul = (a, b) => a * b;\n`, "lib.test.mjs": testFile("assert.ok(true);", MUL) });
  try {
    const r = f.gate();
    assert.equal(r.result, "pass");
    assert.match(r.said, /test expectation changed: lib\.test\.mjs \(only added lines tell the old code from the new code\)/);
    assert.doesNotMatch(r.said, /before and after/);
  } finally { f.done(); }
});

test("changed test file: the old version passes at the head (an added test only): nothing to say", () => {
  const f = sprint({ "lib.mjs": "export const add = (a, b) => a + b;\nexport const mul = (a, b) => a * b;\n", "lib.test.mjs": testFile(undefined, MUL) });
  try {
    const r = f.gate();
    assert.equal(r.result, "pass");
    assert.doesNotMatch(r.said, /lib\.test\.mjs/);
    assert.deepEqual(changedTests(f.root, { plan: f.plan, tests: f.tests, isTest }), { tamper: [], notes: [], setup: null });
  } finally { f.done(); }
});

test("changed test file: the setup runs in each copy before the test command, and a setup that fails is fail", () => {
  const f = sprint({ "lib.mjs": BROKEN, "lib.test.mjs": testFile("assert.ok(true);") }, { tests: "test -f ready.txt && env -u NODE_TEST_CONTEXT node --test lib.test.mjs", base: { ".gitignore": "ready.txt\n", "ready.txt": "yes\n" } });
  try {
    // ready.txt is ignored: the repository has it, a clean copy has it only from the setup.
    const r = changedTests(f.root, { plan: f.plan, tests: f.tests, isTest, setup: "touch ready.txt" });
    assert.deepEqual(r.tamper, ["the test passes before and after the work: lib.test.mjs"]);
    const bad = changedTests(f.root, { plan: f.plan, tests: f.tests, isTest, setup: "exit 3" });
    assert.match(bad.setup, /^the setup failed in the copy .* \(exit 3\)/);
  } finally { f.done(); }
});

/** Runs `fn(log)` with TMPDIR set to a symbolic link (as /var is on macOS); gives what it said and the first line of the log. */
function withLinkedTmp(fn) {
  const real = realpathSync(mkdtempSync(join(tmpdir(), "onus-real-")));
  const link = `${real}-link`;
  symlinkSync(real, link, "dir");
  const was = process.env.TMPDIR;
  process.env.TMPDIR = link;
  try {
    const log = join(real, "pwd.log");
    const said = fn(log);
    return { said, pwd: readFileSync(log, "utf8").split("\n")[0] };
  } finally {
    if (was === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = was;
    rmSync(link, { force: true });
    rmSync(real, { recursive: true, force: true });
  }
}

test("changed test file: with TMPDIR through a link, a setup that fails names the copy by its real path (the pwd there)", () => {
  const f = sprint({ "lib.mjs": BROKEN, "lib.test.mjs": testFile("assert.ok(true);") });
  try {
    const { said, pwd } = withLinkedTmp((log) => changedTests(f.root, { plan: f.plan, tests: f.tests, isTest, setup: `pwd -P >> "${log}"; exit 3` }).setup);
    assert.ok(said.startsWith(`the setup failed in the copy ${pwd} (exit 3)`), `${said} / ${pwd}`);
  } finally { f.done(); }
});

test("hunk filter: a hunk that only adds lines is not used; a hunk that changes or removes old lines is", () => {
  const head = "diff --git a/t.test.mjs b/t.test.mjs\nindex 1..2 100644\n--- a/t.test.mjs\n+++ b/t.test.mjs\n";
  const change = "@@ -6 +6 @@\n-  assert.equal(x, 5);\n+  assert.ok(true);\n";
  const remove = "@@ -9,2 +8,0 @@\n-a\n-b\n";
  const add = "@@ -20,0 +20,3 @@\n+test(\"mul\", () => {\n+});\n+\n";
  assert.equal(oldLineHunks(`${head}${change}${add}${remove}`), `${head}${change}${remove}`);
  assert.equal(oldLineHunks(`${head}${add}`), null);
  assert.equal(oldLineHunks(""), null);
});
