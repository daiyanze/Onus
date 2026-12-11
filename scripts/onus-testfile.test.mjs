// A check names the test files that it runs, `// test: <path>` in its first lines (onus-more.mjs): the lock holds the
// content of each file. Each rule has a test here: the lines, the lock entry, the refusals, the plan commit, the
// tamper lines, `--add`, a void, a lock of before the rule, and the evidence.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { addCheck, lock, verify } from "./onus.mjs";
import { heldTests, namedPaths, namedTests, testFileFaults, testFileLines, testNames, voidCheck } from "./onus-more.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const sha = (t) => createHash("sha256").update(t).digest("hex");
const T = "test/app.test.mjs";
const TEXT = "// the test of the app\n";
// A check that passes when app.txt holds `needs`; `head`: its first lines.
const body = (head, needs = "hello") => `${head}\nimport { readFileSync } from "node:fs";\nif (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("no ${needs}"); process.exit(1); }\nconsole.log("has ${needs}");\n`;

/** A repository on the branch `work` with app.txt and the request of sprint s1. */
function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-testfile-test-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  const lockOf = () => JSON.parse(readFileSync(join(root, "acceptance/s1/LOCK.json"), "utf8"));
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  const onus = (...args) => { const r = spawnSync("node", [CLI, ...args], { cwd: root, encoding: "utf8", env: ENV }); return { exit: r.status, all: `${r.stdout}${r.stderr}` }; };
  return { root, git, put, commit, lockOf, onus, done: () => rmSync(root, { recursive: true, force: true }) };
}

test("test line: the paths are on the first 5 lines, with // or #, one for each line", () => {
  assert.deepEqual(testNames("// level: test\n// test: test/a.test.mjs\n//test:  lib/b_test.py  \nx\n# test: c.sh\n// test: late.mjs\n"), ["test/a.test.mjs", "lib/b_test.py", "c.sh"]);
  assert.deepEqual(testNames("// level: test\n// the test: no\nconst test = 1;\n"), []);
});

test("test line: the lock entry of the check holds the hash of each named file; a check with none has no field", () => {
  const f = fixture();
  try {
    f.put(T, TEXT);
    f.put("lib/other_test.py", "# other\n");
    f.put("acceptance/s1/1-app.mjs", body(`// level: test\n// test: ./${T}\n// test: lib/other_test.py`));
    f.put("acceptance/s1/2-plain.mjs", body("// level: surface"));
    lock(f.root, "s1");
    const l = f.lockOf();
    assert.deepEqual(l.checks[0].testFiles, { [T]: sha(TEXT), "lib/other_test.py": sha("# other\n") });
    assert.deepEqual(Object.keys(l.checks[1]), ["file", "failExit", "failOutput"]);
    assert.deepEqual(Object.keys(l), ["version", "sprint", "request", "tests", "files", "checks", "added"], "the lock has no new field at its top");
    assert.deepEqual(namedPaths(l), [T, "lib/other_test.py"]);
    assert.deepEqual(testFileLines(l), [`Test files that the lock holds: \`${T}\` (1-app.mjs), \`lib/other_test.py\` (1-app.mjs).`]);
    assert.deepEqual(testFileLines({ checks: [{ file: "1-a.mjs" }] }), []);
  } finally { f.done(); }
});

test("test line: onus lock refuses a file that is not there, not in the repository or in acceptance/; no lock, and no check runs", () => {
  const f = fixture();
  const out = realpathSync(mkdtempSync(join(tmpdir(), "onus-testfile-out-")));
  try {
    writeFileSync(join(out, "x.test.mjs"), TEXT);
    f.put("acceptance/s1/helper.mjs", "// helper\n");
    f.put("ran.mjs", "");
    const marks = `import { writeFileSync } from "node:fs";\nwriteFileSync("ran.txt", "ran");`;
    for (const [path, why] of [["test/none.test.mjs", "is not there"], ["test", "is not there"], [join(out, "x.test.mjs"), "is not in the repository"], ["../x.test.mjs", "is not in the repository"], ["acceptance/s1/helper.mjs", "is in acceptance/"], ["", "is not in the repository"]]) {
      f.put("test/.keep", "");
      f.put("acceptance/s1/1-app.mjs", body(`// level: test\n// test: ${path}\n${marks}`));
      const r = f.onus("lock", "s1", "--no-tests");
      assert.equal(r.exit, 1, r.all);
      assert.ok(r.all.includes(`onus: 1-app.mjs is refused: its test file ${path || "(no path)"} ${why}.`), r.all);
      assert.ok(!existsSync(join(f.root, "acceptance/s1/LOCK.json")), "no lock");
      assert.ok(!existsSync(join(f.root, "ran.txt")), "the check did not run");
      assert.throws(() => lock(f.root, "s1"), /is refused: its test file/, "the function refuses too");
      assert.ok(!existsSync(join(f.root, "acceptance/s1/LOCK.json")), "no lock from the function");
      rmSync(join(f.root, "ran.txt"), { force: true });
    }
  } finally { f.done(); rmSync(out, { recursive: true, force: true }); }
});

test("test line: the plan commit holds the named file; verify passes, names it in the evidence, and a change or a removal is tamper", () => {
  const f = fixture();
  try {
    f.put(T, TEXT);
    f.put("acceptance/s1/1-app.mjs", body(`// level: test\n// test: ${T}`));
    const l = f.onus("lock", "s1", "--no-tests");
    assert.match(l.all, new RegExp(`Commit acceptance/s1/ and ${T} alone, before any work\\.`));
    f.commit("plan: s1");
    f.put("app.txt", "hello\n");
    f.commit("work");
    const r = verify(f.root, "s1", { base: "main" });
    assert.deepEqual([r.result, r.found], ["pass", []]);
    assert.ok(readFileSync(join(f.root, "evidence/s1.md"), "utf8").includes(`Test files that the lock holds: \`${T}\` (1-app.mjs).`));
    f.put(T, `${TEXT}// more\n`);
    const changed = f.onus("verify", "s1", "--base", "main");
    assert.equal(changed.exit, 2);
    assert.ok(changed.all.includes(`tamper: changed: ${T} (the test file that 1-app.mjs names)`), changed.all);
    rmSync(join(f.root, T));
    assert.ok(verify(f.root, "s1", { write: false }).found.includes(`deleted: ${T} (the test file that 1-app.mjs names)`));
  } finally { f.done(); }
});

test("test line: a named file in a commit before the plan commit is not work before the plan commit; a file with no name is", () => {
  const f = fixture();
  try {
    f.put(T, TEXT);
    f.put("early.txt", "early\n");
    f.commit("the test file, early");
    f.put("acceptance/s1/1-app.mjs", body(`// level: test\n// test: ${T}`));
    lock(f.root, "s1");
    f.commit("plan: s1");
    f.put("app.txt", "hello\n");
    f.commit("work");
    assert.deepEqual(verify(f.root, "s1", { base: "main", write: false }).found, ["work before the plan commit: early.txt"]);
  } finally { f.done(); }
});

test("test line: a file in the plan commit that no check names is still work", () => {
  const f = fixture();
  try {
    f.put(T, TEXT);
    f.put("acceptance/s1/1-app.mjs", body("// level: test"));
    lock(f.root, "s1");
    f.commit("plan: s1");
    assert.deepEqual(verify(f.root, "s1", { write: false }).found, [`the plan commit holds work: ${T}`]);
  } finally { f.done(); }
});

test("test line: --add holds the file of the new check, and refuses a file that a live check holds with other content", () => {
  const f = fixture();
  try {
    f.put(T, TEXT);
    f.put("acceptance/s1/1-app.mjs", body(`// level: test\n// test: ${T}`));
    lock(f.root, "s1");
    f.commit("plan: s1");
    f.put("test/more.test.mjs", "// more\n");
    f.put("acceptance/s1/2-more.mjs", body("// level: test\n// test: test/more.test.mjs", "more"));
    addCheck(f.root, "s1", "2-more.mjs");
    assert.deepEqual(f.lockOf().added[0].testFiles, { "test/more.test.mjs": sha("// more\n") });
    f.commit("add 2");
    f.put("app.txt", "hello\nmore\n");
    f.commit("work");
    assert.equal(verify(f.root, "s1", { write: false }).result, "pass");
    f.put("test/more.test.mjs", "// less\n");
    assert.deepEqual(verify(f.root, "s1", { write: false }).found, ["changed: test/more.test.mjs (the test file that 2-more.mjs names)"]);
    f.put("test/more.test.mjs", "// more\n");
    // A new check names the file of check 1, and the file has other content now.
    f.put(T, "// other\n");
    f.put("acceptance/s1/3-again.mjs", body(`// level: test\n// test: ${T}`, "again"));
    const before = JSON.stringify(f.lockOf());
    const r = f.onus("lock", "s1", "--add", "3-again.mjs");
    assert.equal(r.exit, 1);
    assert.ok(r.all.includes(`3-again.mjs is refused: its test file ${T} has other content in the lock (1-app.mjs names it).`), r.all);
    assert.equal(JSON.stringify(f.lockOf()), before, "the lock did not change");
  } finally { f.done(); }
});

test("test line: a void releases the file; a file that another live check names stays; a replacement holds the new content", () => {
  const held = (lock, without) => Object.fromEntries([...heldTests(lock, without)].map(([p, h]) => [p, `${h.by} ${h.hash}`]));
  const made = { checks: [{ file: "1-a.mjs", testFiles: { "t/a": "h1", "t/b": "h2" } }, { file: "2-b.mjs", testFiles: { "t/b": "h2" } }, { file: "3-c.mjs" }], added: [] };
  assert.deepEqual(held(made), { "t/a": "1-a.mjs h1", "t/b": "1-a.mjs h2" });
  assert.deepEqual(held(made, "1-a.mjs"), { "t/b": "2-b.mjs h2" });
  const voided = { ...made, voids: [{ file: "1-a.mjs", reason: "r", replace: "4-d.mjs", testFiles: { "t/a": "h9" } }] };
  assert.deepEqual(held(voided), { "t/b": "2-b.mjs h2", "t/a": "4-d.mjs h9" });
  assert.deepEqual(namedPaths(voided), ["t/a", "t/b"]);
  const f = fixture();
  try {
    f.put(T, TEXT);
    f.put("acceptance/s1/1-app.mjs", body(`// level: test\n// test: ${T}`, "helo"));
    f.put("acceptance/s1/2-plain.mjs", body("// level: surface"));
    lock(f.root, "s1");
    f.commit("plan: s1");
    f.put(T, "// corrected\n");
    assert.deepEqual(testFileFaults(f.root, f.lockOf()), [`changed: ${T} (the test file that 1-app.mjs names)`]);
    f.put("acceptance/s1/3-app.mjs", body(`// level: test\n// test: ${T}`));
    voidCheck(f.root, "s1", { file: "1-app.mjs", reason: "a wrong word", replace: "3-app.mjs" });
    assert.deepEqual(f.lockOf().voids[0].testFiles, { [T]: sha("// corrected\n") });
    assert.deepEqual(f.lockOf().checks[0].testFiles, { [T]: sha(TEXT) }, "the entry of the voided check stays: the lock chain holds it");
    f.commit("void 1, replaced by 3");
    f.put("app.txt", "hello\n");
    f.commit("work");
    assert.deepEqual(verify(f.root, "s1", { base: "main", write: false }).found, []);
    f.put(T, TEXT);
    assert.deepEqual(verify(f.root, "s1", { write: false }).found, [`changed: ${T} (the test file that 3-app.mjs names)`]);
  } finally { f.done(); }
});

test("test line: a lock of before the rule (a test line in the check, no field in the lock) stays valid", () => {
  const f = fixture();
  try {
    f.put(T, TEXT);
    f.commit("a test file");
    f.git("checkout", "-q", "main"); f.git("merge", "-q", "--ff-only", "work"); f.git("checkout", "-q", "work");
    f.put("acceptance/s1/1-app.mjs", body(`// level: test\n// test: ${T}`));
    lock(f.root, "s1");
    const l = f.lockOf();
    delete l.checks[0].testFiles;
    writeFileSync(join(f.root, "acceptance/s1/LOCK.json"), `${JSON.stringify(l, null, 2)}\n`);
    f.commit("plan: s1");
    f.put("app.txt", "hello\n");
    f.put(T, "// changed by the work\n");
    f.commit("work");
    const r = verify(f.root, "s1", { base: "main", write: false });
    assert.deepEqual([r.result, r.found], ["pass", []]);
    assert.deepEqual(namedTests(f.root, "s1", "2-none.mjs"), {});
  } finally { f.done(); }
});
