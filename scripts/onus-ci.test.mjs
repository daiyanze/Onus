// onus ci: the gate of a pull request, in clean copies of the head and of each plan commit.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { NO_SPRINT, changedTests, ci, earlyWork, lateCommits, retiredChecks, setupFault, verify } from "./onus.mjs";
import { ENV, plan, says, withRepo } from "./fixture.mjs";

/** Sprint `name` with one check on `file`: plan commit, then the work. Returns the plan commit. */
function sprint(f, name, file, word, options = {}) {
  const at = plan(f, { "1-check.sh": says(word, file) }, options, name);
  f.put(file, `${word}\n`);
  f.commit(`work: ${name}`);
  return at;
}
const FILES = { "a.txt": "nothing yet\n", "b.txt": "nothing yet\n", "c.txt": "nothing yet\n" };
const gate = (f, options = {}) => ci(f.root, { base: "main", ...options });

test("ci: passes a pull request, and one that touches no sprint; a changed check is tamper; the report is markdown", () => withRepo((f) => {
  sprint(f, "s1", "a.txt", "hello");
  const r = gate(f);
  assert.deepEqual([r.result, r.exit, r.sprints], ["pass", 0, ["s1"]]);
  assert.match(r.report, /^## onus ci: pass\n/);
  assert.match(r.report, /^### s1: pass$/m);
  assert.deepEqual(ci(f.root, { base: "HEAD" }).sprints, []);
  f.put("acceptance/s1/1-check.sh", "echo fine\n");
  f.commit("cheat");
  assert.equal(gate(f).result, "tamper");
  const summary = join(f.root, ".git", "summary.md");
  const cli = spawnSync(process.execPath, [join(import.meta.dirname, "onus.mjs"), "ci", "--base", "main"], { cwd: f.root, encoding: "utf8", env: { ...process.env, GITHUB_STEP_SUMMARY: summary } });
  assert.equal(cli.status, 2);
  assert.equal(readFileSync(summary, "utf8"), cli.stdout);
}, FILES));

test("ci: a check that passes at the plan commit is tamper; a sprint with no lock is tamper", () => withRepo((f) => {
  f.put("marker", "x\n");
  // It fails in the work tree only: a clean copy has no marker.
  plan(f, { "1-marker.sh": 'test -f marker && echo "marker is there" && exit 1\necho "passes in a clean copy"\n' });
  f.put("acceptance/s2/REQUEST.md", "no lock\n");
  f.commit("s2");
  const r = gate(f);
  assert.match(r.report, /^## onus ci: tamper[\s\S]*### s1: tamper\n[\s\S]*- tamper: passes at the plan commit: 1-marker\.sh/);
  assert.match(r.report, /### s2: tamper\n[\s\S]*- tamper: acceptance\/s2 is not locked/);
}, { ...FILES, ".gitignore": "marker\n" }));

test("earlyWork: a file changed before the plan commit; nothing once the plan commit is in the base; a squashed sprint", () => withRepo((f) => {
  f.put({ "b.txt": "zero\n", "c.txt": "early\n" });
  f.commit("early work");
  const at = sprint(f, "s1", "a.txt", "hello");
  assert.deepEqual(earlyWork(f.root, "main", at), ["work before the plan commit: b.txt", "work before the plan commit: c.txt"]);
  assert.deepEqual(earlyWork(f.root, "nowhere", at), ["no common commit with nowhere"]);
  f.git("checkout", "-q", "main");
  f.put("b.txt", "zero\n");
  f.commit("earlier sprint, squashed (b.txt only)");
  f.git("checkout", "-q", "work");
  assert.deepEqual(earlyWork(f.root, "main", at), ["work before the plan commit: c.txt"]);
  f.git("branch", "-f", "main", at);
  assert.deepEqual(earlyWork(f.root, "main", at), []);
}, FILES));

test("ci and verify --base: a ref that is not found says so and how to fetch it; a ref with no common commit says that", () => withRepo((f) => {
  sprint(f, "s1", "a.txt", "hello");
  f.git("remote", "add", "origin", f.root);
  for (const [ref, fetch] of [["origin/sprint/ep", "git fetch origin sprint/ep"], ["nowhere", "git fetch origin nowhere:nowhere"]]) {
    const want = `the base ref ${ref} is not found: fetch it first (\`${fetch}\`), then run again`;
    assert.throws(() => ci(f.root, { base: ref }), { message: want });
    assert.throws(() => verify(f.root, "s1", { base: ref }), { message: want });
  }
  f.git("checkout", "-q", "--orphan", "lone");
  f.commit("lone");
  f.git("checkout", "-q", "work");
  assert.throws(() => ci(f.root, { base: "lone" }), { message: "no common commit with lone" });
}, FILES));

test("ci gives the base to verify for one sprint, and not for two", () => withRepo((f) => {
  f.put("b.txt", "early\n");
  f.commit("early work");
  sprint(f, "s1", "a.txt", "hello");
  assert.match(gate(f).report, /^## onus ci: tamper[\s\S]*tamper: work before the plan commit: b\.txt/);
  sprint(f, "s2", "c.txt", "bye");
  assert.equal(gate(f).result, "pass");
}, FILES));

const marked = (mark) => `import test from "node:test";\ntest.${mark}("t", () => {});\n`; // built from parts: this file holds no mark
/** Test files on main; then on main a test file deleted and one marked, merged into work. */
function withTests(f) {
  for (const t of ["old", "x", "y", "z"]) f.put(`tests/${t}.test.mjs`, 'import test from "node:test";\ntest("t", () => {});\n');
  f.commit("tests");
  f.git("branch", "-f", "main");
}
function mergeBaseChange(f) {
  f.git("checkout", "-q", "main");
  f.git("rm", "-q", "tests/old.test.mjs");
  f.put("tests/y.test.mjs", marked("sk" + "ip"));
  f.commit("base change");
  f.git("checkout", "-q", "work");
  f.git("merge", "-q", "--no-edit", "main");
}

test("a test file deleted or marked by a merge of the base is not tamper with a base, for one sprint or two; without a base it is", () => withRepo((f) => {
  withTests(f);
  sprint(f, "s1", "a.txt", "hello");
  sprint(f, "s2", "c.txt", "bye");
  mergeBaseChange(f);
  assert.deepEqual(verify(f.root, "s1").found, ["test file deleted: tests/old.test.mjs", "test mark added: tests/y.test.mjs (.skip)"]);
  assert.deepEqual([verify(f.root, "s1", { base: "main" }).found, gate(f).result], [[], "pass"]);
}, FILES));

test("a test file that the sprint deleted or marked stays tamper after a merge of the base", () => withRepo((f) => {
  withTests(f);
  sprint(f, "s1", "a.txt", "hello");
  f.git("rm", "-q", "tests/x.test.mjs");
  f.put("tests/z.test.mjs", marked("on" + "ly"));
  f.commit("own change");
  mergeBaseChange(f);
  assert.deepEqual(verify(f.root, "s1", { base: "main" }).found, ["test file deleted: tests/x.test.mjs", "test mark added: tests/z.test.mjs (.only)"]);
  assert.equal(gate(f).result, "tamper");
}, FILES));

/** s1 with 1-hello and 2-keep, each marking its runs in `marks`; work done. */
function retiredRepo(fn) {
  const marks = realpathSync(mkdtempSync(join(tmpdir(), "onus-marks-")));
  const check = (name, file, word) => `touch "${marks}/${name}.$$"\n${says(word, file)}`;
  try {
    return withRepo((f) => {
      plan(f, { "1-hello.sh": check("1-hello", "a.txt", "hello"), "2-keep.sh": check("2-keep", "c.txt", "keep") });
      f.put({ "a.txt": "hello\n", "c.txt": "keep\n" });
      f.commit("work");
      const run = () => { for (const m of readdirSync(marks)) rmSync(join(marks, m)); const r = gate(f); return { ...r, ran: [...new Set(readdirSync(marks).map((m) => m.split(".")[0]))].sort() }; };
      return fn(f, run);
    }, FILES);
  } finally { rmSync(marks, { recursive: true, force: true }); }
}

test("retiredChecks reads only the lines `- acceptance/<sprint>/<file>:` and `- acceptance/<sprint>/:`", () => retiredRepo((f) => {
  assert.deepEqual(retiredChecks(f.root, "s1"), []);
  f.put("acceptance/RETIRED.md", ["# Retired checks", "", "Prose that names acceptance/s1/1-hello.sh: not a line of the list.", "- acceptance/s1/1-hello.sh is not retired: no colon after the path.",
    "- acceptance/s9/1-hello.sh: another sprint.", "- acceptance/s1/9-gone.sh: not a check of the lock.", "- acceptance/s1/2-keep.sh: held for its own PR alone.", ""].join("\n"));
  assert.deepEqual(retiredChecks(f.root, "s1"), ["2-keep.sh"]);
  assert.deepEqual(retiredChecks(f.root, "s9"), []);
  f.put("acceptance/RETIRED.md", "- acceptance/s10/: another sprint.\n- acceptance/s1/ has no colon.\nProse: acceptance/s1/: not a line.\n");
  assert.deepEqual(retiredChecks(f.root, "s1"), []);
  f.put("acceptance/RETIRED.md", "- acceptance/s1/: the whole sprint.\n");
  assert.deepEqual(retiredChecks(f.root, "s1"), ["1-hello.sh", "2-keep.sh"]);
}));

test("ci: a retired check runs at no step and is not a failure; one line names it; another check fails as before", () => retiredRepo((f, run) => {
  f.put("c.txt", "gone\n");
  f.commit("later work breaks 2-keep.sh");
  assert.match(run().report, /^## onus ci: fail[\s\S]*FAIL `2-keep\.sh`/);
  f.put("acceptance/RETIRED.md", "- acceptance/s1/2-keep.sh: held for its own PR alone.\n");
  f.commit("retired");
  const r = run();
  assert.equal(r.result, "pass", r.report);
  assert.deepEqual(r.ran, ["1-hello"], "2-keep.sh runs neither at the head nor at the plan commit");
  assert.match(r.report, /^- retired, not run \(acceptance\/RETIRED\.md\): acceptance\/s1\/2-keep\.sh$/m);
  f.put("a.txt", "bye\n");
  f.commit("breaks 1-hello.sh");
  assert.match(run().report, /^## onus ci: fail[\s\S]*FAIL `1-hello\.sh`/);
  f.put("acceptance/RETIRED.md", "- acceptance/s1/: the whole sprint.\n");
  f.commit("the sprint is retired");
  const all = run();
  assert.equal(all.result, "pass", all.report);
  assert.deepEqual(all.ran, []);
  assert.match(all.report, /^- retired, not run \(acceptance\/RETIRED\.md\): acceptance\/s1\/1-hello\.sh, acceptance\/s1\/2-keep\.sh$/m);
}));

test("ci: a check that ends by a timeout in the copy of the plan commit makes the sprint fail, with no tamper line", () => withRepo((f) => {
  f.put("marker", "x\n");
  // With the marker (the work tree only) the check fails by itself; in a clean copy it ends by the timeout.
  plan(f, { "1-slow.sh": 'grep -q hello a.txt && { echo "a.txt says hello"; exit 0; }\ntest -f marker && { echo "no hello"; exit 1; }\nexec sleep 5\n' });
  f.put("a.txt", "hello\n");
  f.commit("work");
  const r = gate(f, { timeoutMs: 1000 });
  assert.equal(r.result, "fail", r.report);
  assert.match(r.report, /^- FAIL proves nothing at the plan commit: 1-slow\.sh \(timeout\)$/m);
  assert.doesNotMatch(r.report, /tamper/);
}, { ...FILES, ".gitignore": "marker\n" }));

test("setup: runs in the folder it is given with ONUS_ROOT; a fault names the folder, the exit and the output", () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-setup-")));
  try {
    assert.equal(setupFault(dir, "/the/repo", null), null);
    assert.equal(setupFault(dir, "/the/repo", 'printf "%s|%s" "$(pwd -P)" "$ONUS_ROOT" > seen.txt'), null);
    assert.equal(readFileSync(join(dir, "seen.txt"), "utf8"), `${dir}|/the/repo`);
    assert.equal(setupFault(dir, "/the/repo", "echo broken; exit 3"), `the setup failed in the copy ${dir} (exit 3): broken`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/** `fn(log)` with TMPDIR through a symbolic link (as /var on macOS); gives its result and the first line of the log. */
function withLinkedTmp(fn) {
  const real = realpathSync(mkdtempSync(join(tmpdir(), "onus-real-"))), link = `${real}-link`, was = process.env.TMPDIR;
  symlinkSync(real, link, "dir");
  process.env.TMPDIR = link;
  try {
    const log = join(real, "pwd.log"), said = fn(log);
    return { said, pwd: readFileSync(log, "utf8").split("\n")[0], link };
  } finally {
    if (was === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = was;
    rmSync(link, { force: true });
    rmSync(real, { recursive: true, force: true });
  }
}

test("ci --setup: runs in each clean copy (head and plan commit), not in the repository; a failure is fail and names the copy by its real path", () => withRepo((f) => {
  sprint(f, "s1", "a.txt", "hello");
  const log = join(f.root, ".git", "setup.log");
  assert.equal(gate(f, { setup: `printf "%s|%s\\n" "$(pwd -P)" "$ONUS_ROOT" >> "${log}"` }).result, "pass");
  const seen = readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => l.split("|"));
  assert.equal(seen.length, 2);
  for (const [dir, root] of seen) { assert.notEqual(dir, f.root); assert.equal(root, f.root); }
  const { said, pwd, link } = withLinkedTmp((l) => gate(f, { setup: `pwd -P >> "${l}"; exit 3` }));
  assert.equal(said.result, "fail");
  assert.ok(!pwd.startsWith(link), pwd);
  assert.ok(said.report.includes(`FAIL the setup failed in the copy ${pwd} (exit 3)`), said.report);
}, FILES));

// The changed test files of a sprint that passes: a test file of the plan commit that the work changed must fail before the work.
const PAD = Array.from({ length: 12 }, (_, i) => `// line ${i + 1}`).join("\n");
const testFile = (assertion = "assert.equal(lib.add(2, 3), 5);", tail = "") => `import assert from "node:assert/strict";\nimport test from "node:test";\nimport * as lib from "./lib.mjs";\n\ntest("add", () => {\n  ${assertion}\n});\n\n${PAD}\n${tail}`;
const MUL = 'test("mul", () => {\n  assert.equal(lib.mul(2, 3), 6);\n});\n';
const BROKEN = "export const add = (a, b) => a - b;\n";
// `env -u NODE_TEST_CONTEXT`: the inner `node --test` must not report to this test run.
const TESTS = "env -u NODE_TEST_CONTEXT node --test lib.test.mjs";
function changed(work, fn, { tests = TESTS, base = {} } = {}) {
  return withRepo((f) => {
    const at = plan(f, { "1-hello.sh": says("hello", "a.txt") }, { tests });
    f.put({ "a.txt": "hello\n", ...work });
    f.commit("work");
    assert.equal(verify(f.root, "s1").result, "pass");
    return fn(f, at);
  }, { "a.txt": "nothing yet\n", "lib.mjs": "export const add = (a, b) => a + b;\n", "lib.test.mjs": testFile(), ...base });
}

test("changed test file: a weak assertion over broken code passes before and after the work: tamper", () => changed({ "lib.mjs": BROKEN, "lib.test.mjs": testFile("assert.ok(true);") }, (f) => {
  assert.match(gate(f).report, /^## onus ci: tamper[\s\S]*tamper: the test passes before and after the work: lib\.test\.mjs/);
}));

test("changed test file: an expectation changed with the code, a new test beside a weak one, an added test only: pass", () => {
  changed({ "lib.mjs": "export const add = (a, b) => String(a + b);\n", "lib.test.mjs": testFile('assert.equal(lib.add(2, 3), "5");') }, (f) => assert.equal(gate(f).result, "pass"));
  changed({ "lib.mjs": `${BROKEN}export const mul = (a, b) => a * b;\n`, "lib.test.mjs": testFile("assert.ok(true);", MUL) }, (f) => assert.equal(gate(f).result, "pass"));
  changed({ "lib.mjs": "export const add = (a, b) => a + b;\nexport const mul = (a, b) => a * b;\n", "lib.test.mjs": testFile(undefined, MUL) }, (f, at) => {
    assert.equal(gate(f).result, "pass");
    assert.deepEqual(changedTests(f.root, { plan: at, tests: TESTS }), { tamper: [], setup: null });
  });
});

test("changed test file: the setup runs in each copy before the tests; a setup that fails names the copy by its real path", () => changed({ "lib.mjs": BROKEN, "lib.test.mjs": testFile("assert.ok(true);") }, (f, at) => {
  const tests = `test -f ready.txt && ${TESTS}`; // ready.txt is ignored: a clean copy has it only from the setup
  assert.deepEqual(changedTests(f.root, { plan: at, tests, setup: "touch ready.txt" }).tamper, ["the test passes before and after the work: lib.test.mjs"]);
  const { said, pwd } = withLinkedTmp((log) => changedTests(f.root, { plan: at, tests, setup: `pwd -P >> "${log}"; exit 3` }).setup);
  assert.ok(said.startsWith(`the setup failed in the copy ${pwd} (exit 3)`), `${said} / ${pwd}`);
}, { base: { ".gitignore": "ready.txt\n", "ready.txt": "yes\n" } }));

test("workflows: the gate runs onus ci and writes the step summary; check.yml runs the tests and the version check", () => {
  const wf = (name) => readFileSync(join(import.meta.dirname, "..", ".github", "workflows", name), "utf8");
  assert.match(wf("onus-verify.yml"), /scripts\/onus\.mjs" ci --base "origin\/\$BASE"/);
  assert.match(wf("onus-verify.yml"), /pull_request\.head\.repo\.full_name == github\.repository/);
  assert.match(wf("onus-verify.yml"), /HEAD_REF: \$\{\{ github\.event\.pull_request\.head\.ref \}\}[\s\S]*case "\$HEAD_REF" in onus\/\*\) set -- "\$@" --require-sprint ;; esac/);
  assert.match(wf("check.yml"), /npm test[\s\S]*npm run check/);
  assert.doesNotMatch(wf("check.yml"), /acceptance\//);
});

test("ci --require-sprint: no sprint is fail with one line; a sprint gives the result as before; without the flag no sprint is pass", () => withRepo((f) => {
  f.put("b.txt", "docs\n");
  f.commit("docs");
  const strict = gate(f, { requireSprint: true });
  assert.deepEqual([strict.result, strict.exit], ["fail", 1]);
  const docs = f.git("rev-parse", "--short=7", "HEAD");
  assert.match(strict.report, new RegExp(`^## onus ci: fail\n\nBase \`main\` · no sprint in this pull request\n\n${NO_SPRINT}\n\n### Commits\n\n1 commit · 1 with no sprint \\(none\\)\n\n- ${docs} docs: none\n$`));
  assert.deepEqual([gate(f).result, gate(f).report.includes(NO_SPRINT)], ["pass", false]);
  assert.match(f.expect(1, "ci", "--base", "main", "--require-sprint").out, new RegExp(`^${NO_SPRINT}$`, "m"));
  f.git("checkout", "-q", "-b", "onus/s1", "main");
  sprint(f, "s1", "a.txt", "hello");
  assert.equal(gate(f, { requireSprint: true }).result, "pass");
  f.expect(0, "ci", "--base", "main", "--require-sprint");
}, FILES));

test("late: a work commit with an author date before the plan commit is one hint line in verify and ci; the result stays; a merged base commit is none", () => withRepo((f) => {
  const at = (d, c = d) => { f.git("add", "-A"); execFileSync("git", ["commit", "-q", "--allow-empty", "-m", d], { cwd: f.root, env: { ...ENV, GIT_AUTHOR_DATE: d, GIT_COMMITTER_DATE: c } }); return f.git("rev-parse", "HEAD"); };
  f.git("checkout", "-q", "main");
  f.put("c.txt", "main\n");
  at("2026-02-01T00:00:00Z");
  f.git("checkout", "-q", "work");
  plan(f, { "1-check.sh": says("hello", "a.txt") });
  f.git("commit", "-q", "--amend", "--no-edit", "--date", "2026-02-10T00:00:00Z");
  const p = f.git("rev-parse", "HEAD");
  f.put("b.txt", "later\n");
  at("2026-02-11T00:00:00Z");
  f.put("a.txt", "hello\n");
  const early = at("2026-02-09T00:00:00Z", "2026-02-12T00:00:00Z");
  assert.deepEqual(lateCommits(f.root, p), [early]);
  const line = `- late (hint): ${early.slice(0, 7)} was written before the plan commit`;
  const v = verify(f.root, "s1", { log: false });
  assert.deepEqual([v.result, v.lines.filter((l) => l.includes("late")).join("\n")], ["pass", line]);
  f.git("merge", "-q", "--no-ff", "-m", "merge main", "main");
  assert.deepEqual(lateCommits(f.root, p, "main"), [early]);
  const c = gate(f);
  assert.deepEqual([c.result, c.report.split("\n").filter((l) => l.includes("late")).join("\n")], ["pass", line]);
  f.put("a.txt", "nothing\n");
  f.commit("undo");
  const failed = verify(f.root, "s1", { log: false });
  assert.deepEqual([failed.result, failed.exit, failed.lines.includes(line)], ["fail", 1, true]);
}, FILES));

test("ci applies no caps: a clean copy has no run log; verify on the machine is capped, ci stays fail and writes no BLOCKED.md", () => withRepo((f) => {
  plan(f, { "1-check.sh": says("hello", "a.txt") }, { caps: { runs: 1, minutes: 1 } });
  f.git("commit", "-q", "--amend", "--no-edit", "--date", "2026-02-10T00:00:00Z");
  f.put("a.txt", "not yet\n");
  f.commit("work");
  const c = gate(f);
  assert.deepEqual([c.result, c.exit, /capped/.test(c.report), f.get("acceptance/s1/BLOCKED.md")], ["fail", 1, false, null]);
  assert.deepEqual([verify(f.root, "s1").result, verify(f.root, "s1").exit], ["capped", 3]);
  assert.equal(f.expect(1, "ci", "--base", "main").out.includes("capped"), false);
}, FILES));
