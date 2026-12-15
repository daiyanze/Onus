// onus lock and onus verify: the lock, the tamper rules, the lock chain, the run log, test files, cwd and env, paths.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { BRIEF_SECTIONS, CAPS, EXIT, NO_PROGRESS, REPORT_MAX, UNREAL, addCheck, briefFaults, briefNextRound, briefPrompt, briefSkeleton, checkPlace, gitPaths, lock, refusal, report, reportFaults, testNames, transcriptTokens, unquote, verify } from "./onus.mjs";
import { CLI, ENV, body, draft, plan, says, withRepo } from "./fixture.mjs";

const LOCK = "acceptance/s1/LOCK.json", T = "test/app.test.mjs";
const sha = (t) => createHash("sha256").update(t).digest("hex");
const HELLO = { "1-hello.sh": says("hello") };
/** s1 locked with one check (with `options`), the plan commit made, in a repository with one project test. */
const locked = (fn, options = {}) => withRepo((f) => { plan(f, HELLO, options); return fn(f); }, { "app.txt": "nothing yet\n", "test/app.test.sh": "test -f app.txt\n" });
const v = (f, options) => verify(f.root, "s1", options);
const found = (f, options) => v(f, options).found.join("\n");
const putLock = (f, l) => f.put(LOCK, `${JSON.stringify(l, null, 2)}\n`);
const logOf = (f) => { const p = join(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl")); return existsSync(p) ? readFileSync(p, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []; };

test("lock: refuses a check that passes now and a lock made again; keeps the request and the failing run", () => withRepo((f) => {
  draft(f, HELLO);
  f.put({ "acceptance/s1/REQUEST.md": "The app says hello.\n", "app.txt": "hello\n" });
  assert.throws(() => lock(f.root, "s1"), /passes before the work/);
  assert.equal(f.get(LOCK), null);
  f.put("app.txt", "nothing\n");
  assert.equal(lock(f.root, "s1").checks, 1);
  assert.deepEqual([f.lockOf().request, f.lockOf().checks[0].failExit], ["The app says hello.", 1]);
  assert.throws(() => lock(f.root, "s1"), /is locked/);
}));

test("lock: refuses a check that ends by a timeout, a signal, that cannot start, or with exit 0 and no output", () => {
  for (const [file, text, why] of [["1-slow.sh", "sleep 3\nexit 1\n", "timeout"], ["1-killed.sh", "kill -9 $$\n", "signal"], ["1-silent.sh", "exit 0\n", "no output"], ["1-start", "#!/bin/sh\nexit 1\n", "cannot start"]]) withRepo((f) => {
    draft(f, { [file]: text });
    assert.throws(() => lock(f.root, "s1", { timeoutMs: 1000 }), new RegExp(`${file} is refused: ${why}\\.`));
    assert.equal(f.get(LOCK), null, file);
  });
  assert.deepEqual(["timeout", "error", "SIGKILL", "no result", 1, 0].map((exit) => refusal({ exit })), ["timeout", "cannot start", "signal", "no output", null, null]);
});

test("verify: fail before the work, pass after it; a failing check comes first; a silent check does not pass", () => withRepo((f) => {
  plan(f, { ...HELLO, "2-bye.sh": says("bye"), "3-quiet.sh": "grep -q hello app.txt\n" });
  assert.equal(v(f).exit, EXIT.fail);
  f.put("app.txt", "hello\n");
  const r = v(f);
  assert.deepEqual([r.failing, r.rows[2].exit], [["2-bye.sh", "3-quiet.sh"], "no result"]);
  assert.match(r.report, /^## onus verify s1: fail\n\n1 of 3 checks pass · head \w+ · plan \w+ · lock \w{12}$/m);
  assert.ok(r.report.indexOf("FAIL `2-bye.sh`") < r.report.indexOf("pass `1-hello.sh`: app.txt says hello"), r.report);
}));

test("tamper: a changed check, a lock made again around a weaker check, a lock in no commit", () => locked((f) => {
  f.put("app.txt", "hello\n");
  assert.equal(v(f).exit, EXIT.pass);
  f.put("acceptance/s1/1-hello.sh", 'echo "fine" && false\n');
  assert.deepEqual([v(f).exit, v(f).found], [EXIT.tamper, ["changed: 1-hello.sh"]]);
  rmSync(join(f.root, LOCK));
  lock(f.root, "s1");
  assert.match(found(f), /lock entry changed: 1-hello\.sh/);
  f.git("reset", "-q", "--hard", "main");
  f.git("clean", "-fdq");
  plan(f, HELLO);
  f.git("reset", "-q", "--soft", "HEAD~1");
  assert.match(found(f), /the lock is not in a commit/);
}));

test("tamper: a deleted project test, a plan commit that holds work, work before the plan commit with a base", () => {
  locked((f) => {
    rmSync(join(f.root, "test/app.test.sh"));
    assert.deepEqual([v(f).exit, v(f).found], [EXIT.tamper, ["test file deleted: test/app.test.sh"]]);
  });
  withRepo((f) => {
    draft(f, HELLO);
    lock(f.root, "s1");
    f.put("app.txt", "almost\n");
    f.commit("plan and work in one commit");
    assert.match(found(f), /the plan commit holds work: app\.txt/);
  });
  withRepo((f) => {
    f.put("extra.txt", "early work\n");
    f.commit("early work");
    plan(f, HELLO);
    assert.match(found(f, { base: "main" }), /work before the plan commit: extra\.txt/);
  });
});

test("tamper: a plan file under .onus/ is not work, in the plan commit and before it; .onusrc and another file are", () => {
  withRepo((f) => {
    f.put({ ".onus/ep.md": "| s1 | planned |\n", ".onusrc": "x\n" });
    f.commit("plan file, and a file that is not one");
    draft(f, HELLO);
    lock(f.root, "s1");
    f.put(".onus/ep.md", "| s1 | locked |\n");
    f.commit("plan: s1, with the status");
    assert.deepEqual(v(f, { base: "main" }).found, ["work before the plan commit: .onusrc"]);
    f.git("branch", "-f", "main", "HEAD~1");
    assert.deepEqual(v(f, { base: "main" }).found, []);
  });
});

test("the project's tests must pass; --tests runs them one time at the lock; failed at the lock too is said", () => {
  locked((f) => {
    f.put("app.txt", "hello\n");
    assert.deepEqual([v(f).exit, f.lockOf().testsAtLock], [EXIT.pass, { exit: 0, output: "" }]);
    f.put("test/app.test.sh", "false\n");
    assert.deepEqual(v(f).failing, ["project tests"]);
  }, { tests: "sh test/app.test.sh" });
  withRepo((f) => {
    draft(f, HELLO);
    assert.match(f.expect(0, "lock", "s1", "--tests", "echo run >> runs.txt; echo broken; exit 4").all, /^warning: the tests fail before the work .*onus verify cannot pass until they pass\.$/m);
    assert.deepEqual([f.get("runs.txt"), f.lockOf().testsAtLock], ["run\n", { exit: 4, output: "broken" }]);
  });
  for (const [tests, same] of [["echo broken; exit 1", "the same"], ["cat app.txt; exit 1", "not the same"]]) locked((f) => {
    f.put("app.txt", "hello\n");
    assert.match(v(f).report, new RegExp(`The tests failed at the lock too \\(1\\); the output is ${same}\\.`));
  }, { tests });
});

test("lock --add: a new check must fail now, and then counts; an unlocked check file is tamper; a timeout is refused", () => locked((f) => {
  f.put({ "app.txt": "hello\n", "acceptance/s1/2-again.sh": says("hello") });
  assert.match(found(f), /not locked: 2-again\.sh/);
  assert.throws(() => addCheck(f.root, "s1", "2-again.sh"), /passes now/);
  const before = f.get(LOCK);
  f.put("acceptance/s1/2-again.sh", "sleep 3\nexit 1\n");
  assert.throws(() => addCheck(f.root, "s1", "2-again.sh", { timeoutMs: 1000 }), /2-again\.sh is refused: timeout\./);
  assert.equal(f.get(LOCK), before);
  f.put("acceptance/s1/2-again.sh", says("hello world"));
  assert.equal(addCheck(f.root, "s1", "2-again.sh").checks, 2);
  assert.deepEqual(v(f).failing, ["2-again.sh"]);
  f.put("app.txt", "hello world\n");
  assert.equal(v(f).exit, EXIT.pass);
}));

test("blocked: BLOCKED.md needs the three fields", () => locked((f) => {
  f.put("acceptance/s1/BLOCKED.md", "criterion: 1-hello.sh\nmissing:\ntried: nothing\n");
  assert.equal(v(f).exit, EXIT.fail);
  f.put("acceptance/s1/BLOCKED.md", "criterion: 1-hello.sh\nmissing: the text to write\ntried: asked the request\n");
  assert.equal(v(f).exit, EXIT.blocked);
}));

test("blocked: with BLOCKED.md and every check and the tests passing, verify fails with a line that the conflict is not real; a failing check keeps it blocked", () => locked((f) => {
  f.put("acceptance/s1/BLOCKED.md", "criterion: R1 and R2\nmissing: a decision of the person on which one holds\ntried: app.txt\n");
  assert.deepEqual([v(f).result, v(f).exit], ["blocked", EXIT.blocked]);
  f.put("app.txt", "hello\n");
  for (let i = 0; i < NO_PROGRESS + 1; i++) {
    const r = v(f);
    assert.deepEqual([r.result, r.exit, r.capped, r.failing], ["fail", EXIT.fail, null, []]);
    assert.match(r.report, new RegExp(`^## onus verify s1: fail \\(${UNREAL}\\)$`, "m"));
    if (i) f.put("app.txt", `hello ${i}\n`); // other states: no "no progress"
  }
  assert.equal(verify(f.root, "s1", { log: false }).exit, EXIT.fail);
  rmSync(join(f.root, "acceptance/s1/BLOCKED.md"));
  assert.deepEqual([v(f).result, v(f).note], ["pass", ""]);
  f.put("acceptance/s1/BLOCKED.md", "anything\n");
  assert.equal(v(f).exit, EXIT.fail);
}, { caps: { runs: 3 } }));

test(`run log: ${NO_PROGRESS} states with the same failing set are blocked; a run on the state of the last line writes no line`, () => locked((f) => {
  for (let i = 0; i < NO_PROGRESS + 1; i++) assert.equal(v(f).exit, EXIT.fail);
  assert.equal(logOf(f).length, 1);
  for (let i = 1; i < NO_PROGRESS - 1; i++) { f.put("app.txt", `try ${i}\n`); assert.equal(v(f).exit, EXIT.fail); }
  f.put("app.txt", "try again\n");
  assert.deepEqual([v(f).exit, v(f).note, logOf(f).length], [EXIT.blocked, "no progress", NO_PROGRESS]);
}));

test("caps: lock writes the defaults; lock() refuses a cap that is not a positive integer and writes no lock", () => withRepo((f) => {
  draft(f, HELLO);
  for (const caps of [{ runs: 0 }, { minutes: -1 }, { tokens: 2.5 }, { runs: "3" }]) {
    assert.throws(() => lock(f.root, "s1", { caps }), new RegExp(`--max-${Object.keys(caps)[0]} needs a positive integer`));
    assert.equal(f.get(LOCK), null);
  }
  lock(f.root, "s1", { caps: { tokens: 9 } });
  assert.deepEqual([f.lockOf().caps, CAPS], [{ runs: 10, minutes: 120, tokens: 9 }, { runs: 10, minutes: 120, tokens: null }]);
}));

test("caps: a BLOCKED.md by hand stays blocked under the cap; at the cap the result is capped and the file stays", () => locked((f) => {
  const own = "criterion: 1-hello.sh\nmissing: the text to write\ntried: asked the request\n";
  f.put("acceptance/s1/BLOCKED.md", own);
  assert.deepEqual([v(f).result, v(f).exit], ["blocked", EXIT.blocked]);
  f.put("app.txt", "other\n");
  const r = v(f);
  assert.deepEqual([r.result, r.exit, r.lines.at(-1), f.get("acceptance/s1/BLOCKED.md")], ["capped", EXIT.capped, "- capped: runs 2 of 2", own]);
  assert.equal(verify(f.root, "s1", { log: false }).result, "blocked");
}, { caps: { runs: 2 } }));

test("caps: tokens count only with a transcript (with the BLOCKED.md of a cap, verify is blocked); tamper at the cap is capped, with the tamper in the report and in BLOCKED.md", () => locked((f) => {
  f.put("app.txt", "other\n");
  assert.equal(v(f, { tokens: 4 }).result, "fail");
  f.put("app.txt", "other 2\n");
  assert.equal(v(f, { tokens: 5 }).result, "capped"); // BLOCKED.md is not in the state: the same state, no new run; with no transcript it is blocked
  assert.deepEqual([v(f).result, v(f).note, logOf(f).length], ["blocked", "see BLOCKED.md", 2]);
  assert.match(f.get("acceptance/s1/BLOCKED.md"), /^criterion: the cap tokens\nmissing: 1-hello\.sh\ntried: 2 runs, 0 minutes, 5 tokens$/m);
  rmSync(join(f.root, "acceptance/s1/BLOCKED.md"));
  f.put("acceptance/s1/1-hello.sh", "echo changed\n");
  const r = v(f, { tokens: 6 });
  assert.deepEqual([r.result, r.found, logOf(f).at(-1).result], ["capped", ["changed: 1-hello.sh"], "tamper"]);
  assert.match(f.get("acceptance/s1/BLOCKED.md"), /^missing: tamper: changed: 1-hello\.sh\ntried: 3 runs, 0 minutes, 6 tokens$/m);
}, { caps: { tokens: 5, runs: 50 } }));

test("transcriptTokens: input, cache creation and output tokens of each assistant message, once for each id; no cache reads; null with no file", () => withRepo((f) => {
  const u = (i, c, o) => ({ input_tokens: i, cache_creation_input_tokens: c, output_tokens: o, cache_read_input_tokens: 1000 });
  const a = (id, usage) => JSON.stringify({ type: "assistant", message: { id, usage } });
  const path = join(f.root, ".git", "t.jsonl");
  writeFileSync(path, [a("m1", u(1, 2, 3)), a("m1", u(1, 2, 3)), a("m2", u(10, 0, 20)), a(undefined, u(100, 0, 0)), a(undefined, u(100, 0, 0)), "not json", JSON.stringify({ type: "user", message: { usage: u(5, 5, 5) } }), a("m3", {})].join("\n"));
  assert.deepEqual([transcriptTokens(path), transcriptTokens(join(f.root, "none.jsonl")), transcriptTokens(undefined)], [236, null, null]);
}));

test("run log: the state is the work tree with untracked files and no ignored file; a commit keeps it; an old line with no state is another state", () => locked((f) => {
  const path = join(f.root, f.git("rev-parse", "--git-path", "onus-log.jsonl"));
  writeFileSync(path, `${JSON.stringify({ sprint: "s1", result: "fail", failing: ["1-hello.sh"], found: [], stuck: JSON.stringify([["1-hello.sh"], []]) })}\n`);
  f.put({ ".gitignore": "*.tmp\n", "new.txt": "untracked\n" });
  const { state } = v(f);
  assert.equal(logOf(f).length, 2);
  f.put("junk.tmp", "ignored\n");
  assert.equal(v(f).state, state);
  f.commit("work");
  assert.deepEqual([v(f).state, logOf(f).length], [state, 2]);
  writeFileSync(path, `${JSON.stringify({ ...logOf(f)[1], failing: [] })}\n`);
  v(f);
  assert.equal(logOf(f).length, 2, "another failing set on the same state writes a line");
  f.put("other.txt", "untracked\n");
  assert.notEqual(v(f).state, state);
}));

test("lock chain: an added check changed with its hash, or removed with its entry; added keeps its start", () => locked((f) => {
  f.put("acceptance/s1/2-bye.sh", says("bye"));
  addCheck(f.root, "s1", "2-bye.sh");
  f.commit("add a check");
  assert.deepEqual(v(f).found, []);
  const l = f.lockOf(), weak = 'echo "always passes"\n';
  f.put("acceptance/s1/2-bye.sh", weak);
  putLock(f, { ...l, files: { ...l.files, "2-bye.sh": sha(weak) } });
  f.commit("weaken the added check");
  assert.match(found(f), /lock entry changed: 2-bye\.sh/);
  f.git("reset", "-q", "--hard", "HEAD~1");
  rmSync(join(f.root, "acceptance/s1/2-bye.sh"));
  const { "2-bye.sh": gone, ...files } = l.files;
  putLock(f, { ...l, files, added: [] });
  assert.match(found(f), /lock entry changed: 2-bye\.sh/);
  putLock(f, { ...l, added: [{ ...l.added[0], failOutput: "app.txt says bye" }] });
  f.put("acceptance/s1/2-bye.sh", says("bye"));
  assert.match(found(f), /lock added changed/);
}));

test("lock chain: a fixed field changed and put back, testsAtLock rewritten, a commit with no lock: tamper", () => locked((f) => {
  const first = f.lockOf();
  putLock(f, { ...first, tests: "true" });
  f.commit("another test command");
  putLock(f, first);
  f.commit("put back");
  assert.deepEqual(v(f).found, ["the lock changed after the plan commit"]);
  f.git("reset", "-q", "--hard", "HEAD~2");
  putLock(f, { ...first, testsAtLock: { exit: 0, output: "all good" } });
  assert.deepEqual(v(f).found, ["the lock changed after the plan commit"]);
  putLock(f, first);
  f.git("rm", "-q", LOCK);
  f.commit("no lock");
  putLock(f, first);
  f.commit("the lock back");
  assert.match(found(f), /the lock is not there, or is not JSON, at \w{7}/);
}, { tests: "echo broken; exit 1" }));

test("test line: the paths on the first 5 lines; the lock holds each file; a change or a removal is tamper", () => withRepo((f) => {
  assert.deepEqual(testNames("// x\n// test: test/a.test.mjs\n//test:  lib/b_test.py  \nx\n# test: c.sh\n// test: late.mjs\n"), ["test/a.test.mjs", "lib/b_test.py", "c.sh"]);
  assert.deepEqual(testNames("// the test: no\nconst test = 1;\n"), []);
  f.put({ [T]: "// the test\n", "early.txt": "early\n" });
  f.commit("the test file and early work");
  draft(f, { "1-app.mjs": body(`// test: ./${T}`), "2-plain.mjs": body("// no test line") });
  assert.match(f.expect(0, "lock", "s1", "--no-tests").all, new RegExp(`Commit acceptance/s1/ and ${T} alone, before any work\\.`));
  assert.deepEqual(f.lockOf().checks.map((c) => c.testFiles), [{ [T]: sha("// the test\n") }, undefined]);
  f.commit("plan: s1");
  f.put("app.txt", "hello\n");
  f.commit("work");
  assert.deepEqual(v(f, { base: "main" }).found, ["work before the plan commit: early.txt"], "a named file before the plan commit is not work");
  assert.match(v(f).report, new RegExp(`Test files that the lock holds: \`${T}\` \\(1-app\\.mjs\\)`));
  f.put(T, "// changed\n");
  assert.ok(f.expect(EXIT.tamper, "verify", "s1").out.includes(`- tamper: changed: ${T} (the test file that 1-app.mjs names)`));
  rmSync(join(f.root, T));
  assert.ok(v(f).found.includes(`deleted: ${T} (the test file that 1-app.mjs names)`));
}));

test("test line: lock refuses a file that is not there, out of the repository or in acceptance/, before any check runs", () => withRepo((f) => {
  const out = realpathSync(mkdtempSync(join(tmpdir(), "onus-out-")));
  writeFileSync(join(out, "x.test.mjs"), "x\n");
  draft(f, { "helper.mjs": "// helper\n" });
  f.put("test/.keep", "");
  for (const [path, why] of [["test/none.test.mjs", "is not there"], ["test", "is not there"], [join(out, "x.test.mjs"), "is not in the repository"], ["../x.test.mjs", "is not in the repository"], ["acceptance/s1/helper.mjs", "is in acceptance/"], ["", "is not in the repository"]]) {
    f.put("acceptance/s1/1-app.mjs", body(`// test: ${path}\nimport { writeFileSync } from "node:fs";\nwriteFileSync("ran.txt", "ran");`));
    assert.ok(f.expect(1, "lock", "s1", "--no-tests").all.includes(`onus: 1-app.mjs is refused: its test file ${path || "(no path)"} ${why}.`), path);
    assert.throws(() => lock(f.root, "s1"), /is refused: its test file/);
    assert.ok(!existsSync(join(f.root, LOCK)) && !existsSync(join(f.root, "ran.txt")), "no lock, and no check ran");
  }
  rmSync(out, { recursive: true, force: true });
}));

test("test line: a file in the plan commit that no check names is work; --add holds the file of the new check, and refuses other content", () => withRepo((f) => {
  f.put({ [T]: "// one\n", "test/more.test.mjs": "// more\n" });
  plan(f, { "1-app.mjs": body(`// test: ${T}`) });
  f.put("acceptance/s1/2-more.mjs", body("// test: test/more.test.mjs", "more"));
  addCheck(f.root, "s1", "2-more.mjs");
  assert.deepEqual(f.lockOf().added[0].testFiles, { "test/more.test.mjs": sha("// more\n") });
  assert.deepEqual(v(f).found, ["the plan commit holds work: test/more.test.mjs"]);
  f.put({ [T]: "// other\n", "acceptance/s1/3-again.mjs": body(`// test: ${T}`, "again") });
  const before = f.get(LOCK);
  assert.ok(f.expect(1, "lock", "s1", "--add", "3-again.mjs").all.includes(`3-again.mjs is refused: its test file ${T} has other content in the lock (1-app.mjs names it).`));
  assert.equal(f.get(LOCK), before);
}));

test("test line: a lock of before the rule (no testFiles in the lock) stays valid", () => withRepo((f) => {
  f.put(T, "// one\n");
  f.commit("a test file");
  f.git("branch", "-f", "main");
  draft(f, { "1-app.mjs": body(`// test: ${T}`) });
  lock(f.root, "s1");
  const l = f.lockOf();
  delete l.checks[0].testFiles;
  putLock(f, l);
  f.commit("plan: s1");
  f.put({ "app.txt": "hello\n", [T]: "// changed by the work\n" });
  f.commit("work");
  assert.deepEqual([v(f, { base: "main" }).result, v(f, { base: "main" }).found], ["pass", []]);
}));

test("checkPlace: the cwd and the env of the first 5 lines; a cwd out of the repository is a fault", () => withRepo((f) => {
  const put = (text) => { f.put("c.sh", text); return checkPlace(f.root, "c.sh"); };
  assert.deepEqual(put("echo hi\n"), { cwd: f.root, env: {}, fault: null });
  assert.deepEqual(put("# x\n# cwd: lib\n# env: A=1\n#  ENV: B=$ONUS_ROOT/x y \n"), { cwd: join(f.root, "lib"), env: { A: "1", B: `${f.root}/x y` }, fault: null });
  assert.deepEqual(put("// cwd: .\n// env: no value\n"), { cwd: f.root, env: {}, fault: null });
  assert.equal(put("a\nb\nc\nd\ne\n# cwd: lib\n").cwd, f.root);
  for (const out of ["..", "lib/../..", "/tmp"]) assert.match(put(`# cwd: ${out}\n`).fault, /is not in the repository/);
  rmSync(join(f.root, "c.sh"));
  f.put("lib/x.txt", "x\n");
  f.commit("lib");
  plan(f, { "1-here.sh": "# cwd: lib\n# env: WORD=$ONUS_ROOT\ntest -f x.txt && grep -q hello \"$WORD/app.txt\" && echo here\n" });
  f.put("app.txt", "hello\n");
  assert.equal(v(f).exit, EXIT.pass);
}));

const DJANGO = "tests/staticfiles_tests/apps/test/static/test/⊗.txt", QUOTE = 'tests/data/say "hi".txt';
test("paths that git quotes: verify passes, and a deleted or marked test file is named by its real path", () => withRepo((f) => {
  f.git("config", "core.quotePath", "true");
  f.put({ [DJANGO]: "data\n", [QUOTE]: "data\n", "tests/données/café.test.mjs": "data\n" });
  f.commit("odd files");
  assert.match(f.git("ls-files"), /\\342\\212\\227/);
  assert.ok(gitPaths(f.root, "ls-files", "tests").includes(DJANGO));
  plan(f, { "1-hello.mjs": body("// says hello") });
  f.put("app.txt", "hello\n");
  f.commit("work");
  const tampers = (code) => f.expect(code, "verify", "s1").out.split("\n").filter((x) => x.startsWith("- tamper: "));
  assert.deepEqual(tampers(0), []);
  for (const gone of [DJANGO, QUOTE]) {
    f.git("rm", "-q", "--", gone);
    f.commit("delete");
    assert.deepEqual(tampers(2), [`- tamper: test file deleted: ${gone}`]);
    f.git("reset", "-q", "--hard", "HEAD~1");
  }
  const file = 'tests/données/"q" ⊗.test.mjs', mark = [".", "skip"].join(""); // not whole here: this file holds no mark
  f.put(file, `it${mark}('x', () => {});\n`);
  f.commit("mark");
  assert.deepEqual(tampers(2), [`- tamper: test mark added: ${file} (${mark})`]);
  assert.equal(unquote('"b/tests/\\342\\212\\227 say \\"hi\\"\\t.txt"'), 'b/tests/⊗ say "hi"\t.txt');
  assert.equal(unquote("b/tests/with space.txt\t"), "b/tests/with space.txt");
}));

test("the command line: the exit codes, and main through a symbolic link to its folder (#249)", () => locked((f) => {
  f.expect(EXIT.fail, "verify", "s1");
  f.put("app.txt", "hello\n");
  assert.match(f.expect(EXIT.pass, "verify", "s1").out, /^## onus verify s1: pass$/m);
  f.put("acceptance/s1/1-hello.sh", 'echo "fine"\n');
  f.expect(EXIT.tamper, "verify", "s1");
  const link = join(f.root, "..", `${f.root.split("/").pop()}-link`), cli = (path) => spawnSync(process.execPath, [path, "--version"], { encoding: "utf8", env: ENV });
  symlinkSync(join(CLI, ".."), link, "dir");
  const [real, linked] = [cli(CLI), cli(join(link, "onus.mjs"))];
  rmSync(link);
  assert.match(real.stderr, /^onus: /);
  assert.deepEqual([linked.status, linked.stderr], [real.status, real.stderr]);
}));

test("report: the facts say 1 run after one run and 2 runs after two; --check counts each list item on its own", () => locked((f) => {
  f.put("app.txt", "hello\n");
  f.commit("work");
  v(f);
  const d = report(f.root, "s1");
  assert.equal(d.head[1], "1/1 checks · 1 run · 0 min · 1 file +1 -1");
  const proves = d.sections.find((x) => x.name === "What the checks prove").lines;
  const fill = (choices) => [...d.head, "", "What changed: app.txt says hello.", "What the checks prove:", ...proves, "What no check proves:", "- none", "Choices:", ...choices.map((c) => `- ${c}`), "Next: none", ""].join("\n");
  const long = (ch, n) => ch.repeat(n);
  assert.deepEqual(reportFaults(fill([long("a", REPORT_MAX.chars), long("b", REPORT_MAX.chars), long("应", REPORT_MAX.cjk)]), d), []);
  assert.deepEqual(reportFaults(fill(["short", long("a", REPORT_MAX.chars + 1)]), d), [`Choices: ${REPORT_MAX.chars + 1} characters, more than ${REPORT_MAX.chars}`]);
  assert.deepEqual(reportFaults(fill(["short", `a${long("应", REPORT_MAX.cjk)}`]), d), [`Choices: ${REPORT_MAX.cjk + 1} characters, more than ${REPORT_MAX.cjk} (CJK)`]);
  f.put("app.txt", "hello again\n");
  v(f);
  assert.equal(report(f.root, "s1").head[1], "1/1 checks · 2 runs · 0 min · 1 file +1 -1");
}));

test("report: --check refuses words that settle a conflict in a passing report; a report that is not a pass may name it", () => locked((f) => {
  f.put("app.txt", "hello\n");
  f.commit("work");
  v(f);
  const d = report(f.root, "s1");
  const proves = d.sections.find((x) => x.name === "What the checks prove").lines;
  const fill = (changed, choice) => [...d.head, "", `What changed: ${changed}`, "What the checks prove:", ...proves, "What no check proves:", "- none", "Choices:", `- ${choice}`, "Next: none", ""].join("\n");
  assert.deepEqual(reportFaults(fill("app.txt says hello.", "one word: the request shows one"), d), []);
  for (const [changed, choice, word] of [["app.txt says hello.", "R4 wins: it is the last", "wins"], ["app.txt says hello.", "R1 Takes Precedence", "takes precedence"], ["app.txt says hello, read as one word.", "one word", "read as"], ["app.txt says hello.", "hello interpreted as a greeting", "interpreted as"]]) {
    const faults = reportFaults(fill(changed, choice), d);
    assert.equal(faults.length, 1, faults.join("\n"));
    assert.match(faults[0], new RegExp(`"${word}" settles a conflict`));
  }
  assert.deepEqual(reportFaults(fill("app.txt says hello.", "twins: two files"), d), []);
  assert.deepEqual(reportFaults(fill("app.txt says hello.", "R4 wins"), { ...d, result: "fail" }), []);
}));

test("report: --check accepts the bare word conflict; it refuses wins without a resolved: line in COVERAGE.md and accepts it with one", () => {
  for (const resolved of [false, true]) {
    const coverage = `- R1 app.txt says hello | check 1-hello.sh\n${resolved ? '- resolved: R1 vs R2: "hello unless the file is empty"\n' : ""}`;
    withRepo((f) => {
      plan(f, { ...HELLO, "COVERAGE.md": coverage });
      f.put("app.txt", "hello\n");
      f.commit("work");
      v(f);
      const d = report(f.root, "s1");
      assert.equal(d.resolved, resolved);
      const proves = d.sections.find((x) => x.name === "What the checks prove").lines;
      const fill = (choice) => [...d.head, "", "What changed: app.txt says hello.", "What the checks prove:", ...proves, "What no check proves:", "- none", "Choices:", `- ${choice}`, "Next: none", ""].join("\n");
      for (const choice of ["no conflict: one word meets both", "no merge conflict with the base", "the conflict of R1 and R2 was only a guess", "no conflicts left"]) assert.deepEqual(reportFaults(fill(choice), d), [], choice);
      const wins = reportFaults(fill("R1 wins: the request says unless"), d);
      if (resolved) assert.deepEqual(wins, []);
      else assert.deepEqual(wins, ['Choices: "wins" settles a conflict between requirements in a passing report, and COVERAGE.md has no resolved: line; do not choose a reading: write BLOCKED.md and stop']);
      const out = mkdtempSync(join(tmpdir(), "onus-rep-")), file = join(out, "report.md");
      writeFileSync(file, fill("R1 takes precedence, as the request says"));
      try { assert.equal(f.onus("report", "s1", "--check", file).code, resolved ? 0 : 1); } finally { rmSync(out, { recursive: true, force: true }); }
    }, { "app.txt": "nothing yet\n", "test/app.test.sh": "test -f app.txt\n" });
  }
});

test("brief: the skeleton has each section and is not complete; a filled brief has no fault", () => {
  const faults = briefFaults(briefSkeleton("x"));
  for (const s of BRIEF_SECTIONS) assert.ok(faults.some((f) => f.includes(s)), `no fault for the empty ${s}`);
  const filled = BRIEF_SECTIONS.map((s) => `## ${s}\n${{
    Request: "add a --json flag", Interview: "Q1: who reads it?\nA1: a script.\nQ2 [counter]: what if we do not do it?\nA2: I parse CSV.",
    Confirmed: "- words: yes\n- next: /onus", Evidence: "- `app --json | jq .` exits 0 (A1)", Terms: "- idempotent: same result twice → a check that runs it twice (A1)",
  }[s] ?? "- a line (A1, A2)"}\n`).join("\n");
  assert.deepEqual(briefFaults(filled), []);
  assert.match(briefFaults(filled.replace(" → a check that runs it twice", "")).join("\n"), /Terms: no "→/);
  assert.match(briefFaults(filled.replace("exits 0 (A1)", "works (A1)")).join("\n"), /vague word \("works"\)/);
  assert.match(briefFaults(filled.replace("- a line (A1, A2)", "- a line (A1, A7)")).join("\n"), /A7 is not in the Interview/);
});

test("brief: the next round keeps the words; the cap of 10 is for each round; the prompt has no source marks", () => {
  const filled = BRIEF_SECTIONS.map((s) => `## ${s}\n${{
    Request: "add a --json flag", Interview: "Q1: who reads it?\nA1: a script.\nQ2 [counter]: what if we do not do it?\nA2: I parse CSV.",
    Confirmed: "- words: yes\n- next: /onus", Evidence: "- `app --json | jq .` exits 0 (A1)", Terms: "- a term: a meaning → an edge case [inferred]",
  }[s] ?? "- a line (A1, A2)"}\n`).join("\n");
  const next = briefNextRound(filled);
  assert.match(next, /^- round 1: yes\n- words:$/m);
  assert.deepEqual(briefFaults(next), ["Confirmed: no words: the person's words that confirm the summary"]);
  const more = (n) => next.replace("--- round 2 ---\n", `--- round 2 ---\n${Array.from({ length: n }, (_, i) => `Q${i + 3}: ok?\nA${i + 3}: ok.\n`).join("")}`).replace(/^- words:$/m, "- words: best");
  assert.deepEqual(briefFaults(more(30)), []);
  const prompt = briefPrompt(filled);
  assert.match(prompt, /- a term: a meaning → an edge case \(assumed\)/);
  assert.doesNotMatch(prompt, /\(A\d|Q1:/);
});
