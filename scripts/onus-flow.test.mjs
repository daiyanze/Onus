// lock --confirm and --confirmed, onus void, the Stop hook (onus verify --hook) and the PreToolUse guard (onus guard --hook).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { NOT_CONFIRMED, chainFaults, checkSentence, ci, verify, voidCheck } from "./onus.mjs";
import { CLI, ENV, body, plan, repo, withRepo } from "./fixture.mjs";

const DIR = "acceptance/s1", LOCK = `${DIR}/LOCK.json`, CONFIRMED = `${DIR}/CONFIRMED.md`;
const sha = (t) => createHash("sha256").update(t).digest("hex");
/** s1 with one check, not locked; f.lock(...flags): onus lock s1 --no-tests; f.work(): the work commit. */
const confirmRepo = (fn) => withRepo((f) => {
  f.put(`${DIR}/REQUEST.md`, "Sprint s1.\n");
  f.put(`${DIR}/1-hello.mjs`, body("// app.txt has hello."));
  return fn(Object.assign(f, { lock: (...flags) => f.expect(0, "lock", "s1", "--no-tests", ...flags), work: (text = "hello\n") => { f.put("app.txt", text); f.commit("work"); } }));
});

test("checkSentence: the first comment lines as one line, with no head line; null when there is none", () => {
  assert.equal(checkSentence("// cwd: lib\n// It says hello.\nimport x from 'y';\n// a later comment\n"), "It says hello.");
  assert.equal(checkSentence("#!/bin/sh\n# env: A=b\n# test: t/a.sh\n# It says hello,\n# and no more.\n\n# not this\necho\n"), "It says hello, and no more.");
  assert.equal(checkSentence("// cwd: lib\nimport x from 'y';\n// a later comment is not the sentence\n"), null);
  assert.equal(checkSentence(""), null);
});

test("with no --confirm: one line of output, no field in the lock, no CONFIRMED.md, and the flow passes", () => confirmRepo((f) => {
  assert.match(f.lock().out, /^locked: 1 checks, lock [0-9a-f]{12}\. Commit acceptance\/s1\/ alone, before any work\.\n$/);
  assert.deepEqual(["confirm" in f.lockOf(), f.get(CONFIRMED)], [false, null]);
  f.commit("plan");
  f.work();
  assert.doesNotMatch(f.expect(0, "verify", "s1", "--base", "main").out, /confirmed/i);
  f.expect(0, "ci", "--base", "main");
}));

test("lock --confirm: the list has each check and the instruction; a CONFIRMED.md that is there goes", () => confirmRepo((f) => {
  f.put(`${DIR}/2-bare.mjs`, body("", "hello"));
  f.put(CONFIRMED, "- lock: 000000000000\n- words: old\n");
  const rows = f.lock("--confirm").out.trimEnd().split("\n");
  assert.deepEqual([f.lockOf().confirm, f.get(CONFIRMED), rows.length], [true, null, 5]);
  assert.match(rows[0], /^locked: 2 checks, lock [0-9a-f]{12}\./);
  assert.deepEqual(rows.slice(1, 4), ["The checks, for the person:", "- 1-hello.mjs: app.txt has hello.", "- 2-bare.mjs: (no comment line says what it proves)"]);
  assert.match(rows[4], /^Show this list to the person and stop: .*`onus lock s1 --confirmed "<the person's words>"`, then make the plan commit\. .*lock again with --confirm\.$/);
}));

test("--confirmed writes CONFIRMED.md and keeps LOCK.json; the report quotes the words of the plan commit", () => confirmRepo((f) => {
  const id = /lock ([0-9a-f]{12})/.exec(f.lock("--confirm").out)[1], lockText = f.get(LOCK);
  assert.equal(f.expect(0, "lock", "s1", "--confirmed", "  yes, go on ").out, `confirmed: lock ${id}, in acceptance/s1/CONFIRMED.md. Commit acceptance/s1/ alone, before any work.\n`);
  assert.match(f.get(CONFIRMED), new RegExp(`^- lock: ${id}\\n- date: ${new Date().toISOString().slice(0, 10)}\\n- words: yes, go on$`, "m"));
  assert.equal(f.get(LOCK), lockText);
  f.commit("plan");
  f.work();
  // A CONFIRMED.md that changes after the plan commit is not tamper, and its words are not the ones of the report.
  f.put(CONFIRMED, f.get(CONFIRMED).replace("yes, go on", "other words"));
  f.commit("the file changes");
  const v = f.expect(0, "verify", "s1", "--base", "main");
  assert.match(v.out, /The person confirmed the checks before the work: "yes, go on"/);
  assert.doesNotMatch(v.out, /other words/);
}));

test("--confirmed is refused, with no file: no lock, with --confirm, a lock with no --confirm, two lines, with --add, in a commit", () => confirmRepo((f) => {
  const refused = (re, ...args) => { assert.match(f.expect(1, "lock", "s1", ...args).all, re); assert.equal(f.get(CONFIRMED), null); };
  refused(/is not locked: only a lock can be confirmed/, "--confirmed", "ok");
  refused(/go alone/, "--no-tests", "--confirm", "--confirmed", "ok");
  assert.equal(f.get(LOCK), null);
  f.lock();
  refused(/wants no confirmation: it was made with no --confirm/, "--confirmed", "ok");
  rmSync(join(f.root, LOCK));
  f.lock("--confirm");
  for (const words of ["ok\ngo", "   "]) refused(/one line, not empty/, "--confirmed", words);
  refused(/go alone/, "--confirmed", "ok", "--add", "2-more.mjs");
  refused(/go alone/, "--confirm", "--add", "2-more.mjs");
  f.commit("plan");
  refused(/is in a commit: the plan commit is made/, "--confirmed", "ok");
  f.work();
  const tampers = f.expect(2, "verify", "s1").out.split("\n").filter((l) => l.startsWith("- tamper:"));
  assert.equal(tampers.length, 1);
  assert.match(tampers[0], new RegExp(`^- tamper: ${NOT_CONFIRMED}: the plan commit [0-9a-f]{7} has no CONFIRMED\\.md that names its lock [0-9a-f]{12} `));
}));

test("a CONFIRMED.md that names another lock is tamper; the field confirm cannot go out of the lock", () => confirmRepo((f) => {
  f.lock("--confirm");
  f.put(CONFIRMED, "- lock: 000000000000\n- date: 2026-01-01\n- words: ok\n");
  f.commit("plan");
  f.work();
  assert.match(f.expect(2, "verify", "s1").out, new RegExp(`tamper: ${NOT_CONFIRMED}`));
  const { confirm, ...rest } = f.lockOf();
  f.put(LOCK, `${JSON.stringify(rest, null, 2)}\n`);
  f.commit("no confirm");
  assert.match(f.expect(2, "verify", "s1").out, /tamper: the lock changed after the plan commit/);
}));

test("--add and void --replace after a confirmed plan commit need no new confirmation", () => confirmRepo((f) => {
  f.lock("--confirm");
  f.expect(0, "lock", "s1", "--confirmed", "ok");
  f.commit("plan");
  f.put(`${DIR}/2-world.mjs`, body("// app.txt has world.", "world"));
  assert.doesNotMatch(f.expect(0, "lock", "s1", "--add", "2-world.mjs").out, /for the person/);
  f.commit("add");
  f.put(`${DIR}/3-there.mjs`, body("// app.txt has there.", "there"));
  f.expect(0, "void", "s1", "2-world.mjs", "--reason", "world is not in the request", "--replace", "3-there.mjs");
  f.commit("void");
  assert.equal(f.lockOf().confirm, true);
  f.work("hello there\n");
  assert.match(f.expect(0, "verify", "s1", "--base", "main").out, /The person confirmed the checks before the work: "ok"/);
  f.expect(0, "ci", "--base", "main");
}));

// onus void. A check that appends "<needs> ran" to $VOID_LOG when it is set.
const vbody = (needs) => `import { appendFileSync, readFileSync } from "node:fs";\nif (process.env.VOID_LOG) appendFileSync(process.env.VOID_LOG, "${needs} ran\\n");\nif (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("no ${needs}"); process.exit(1); }\nconsole.log("has ${needs}");\n`;
/** s1: 1-pages (wrong: "pages 26"), 2-hello (right), 3-colour (wrong). Locked, plan commit, work commit. f.refused: voidCheck refuses, the lock stays. */
const voidRepo = (fn) => withRepo((f) => {
  plan(f, { "1-pages.mjs": vbody("pages 26"), "2-hello.mjs": vbody("hello"), "3-colour.mjs": vbody("colour red") });
  f.put("app.txt", "hello\npages 25\ncolour blue\n");
  f.commit("work");
  return fn(Object.assign(f, { refused: (options, why) => { const before = f.get(LOCK); assert.throws(() => voidCheck(f.root, "s1", options), why); assert.equal(f.get(LOCK), before); } }));
});

test("void: refused with no reason, an empty one or two lines; only a locked check that fails now and is not voided yet", () => voidRepo((f) => {
  for (const reason of [null, "", "   ", "one\ntwo"]) f.refused({ file: "1-pages.mjs", reason }, /one line, not empty/);
  f.refused({ file: "2-hello.mjs", reason: "r" }, /passes now/);
  f.put(`${DIR}/9-other.mjs`, "process.exit(1);\n");
  f.refused({ file: "9-other.mjs", reason: "r" }, /not a locked check/);
  voidCheck(f.root, "s1", { file: "1-pages.mjs", reason: "26 was the old off-by-one" });
  f.refused({ file: "1-pages.mjs", reason: "again" }, /voided already/);
}));

test("void --replace: a new check file that fails at the plan commit; the lock keeps the void, the hashes and the run", () => voidRepo((f) => {
  const at = (file) => ({ file: "3-colour.mjs", reason: "no colour in the request", replace: file });
  f.refused(at("1-pages.mjs"), /locked already/);
  f.refused(at("8-none.mjs"), /not a check file/);
  f.put(`${DIR}/6-early.mjs`, 'import { readFileSync } from "node:fs";\nreadFileSync("acceptance/s1/REQUEST.md");\nconsole.log("there");\n');
  f.refused(at("6-early.mjs"), /passes at the plan commit/);
  rmSync(join(f.root, DIR, "6-early.mjs"));
  f.put(`${DIR}/7-colour.mjs`, vbody("colour blue"));
  assert.equal(voidCheck(f.root, "s1", at("7-colour.mjs")).replace, "7-colour.mjs");
  const l = f.lockOf();
  assert.deepEqual([l.files["7-colour.mjs"], l.files["3-colour.mjs"]], [sha(vbody("colour blue")), sha(vbody("colour red"))]);
  assert.deepEqual([l.voids[0].file, l.voids[0].reason, l.voids[0].replace, l.voids[0].failExit], ["3-colour.mjs", "no colour in the request", "7-colour.mjs", 1]);
  // A check that passes now (it depends on the clock) is voided only with a replacement.
  f.refused({ file: "2-hello.mjs", reason: "clock" }, /passes now.*--replace/);
  f.put(`${DIR}/8-pages.mjs`, vbody("pages 25"));
  voidCheck(f.root, "s1", { file: "2-hello.mjs", reason: "clock", replace: "8-pages.mjs" });
  assert.equal(f.lockOf().voids[1].voidExit, 0);
  f.commit("voids");
  assert.deepEqual(verify(f.root, "s1").rows.map((x) => x.file), ["1-pages.mjs", "7-colour.mjs", "8-pages.mjs"]);
}));

test("void: the lock chain keeps each void; verify does not run a voided check; the report lists each void", () => voidRepo((f) => {
  f.put(`${DIR}/4-pages.mjs`, vbody("pages 25"));
  voidCheck(f.root, "s1", { file: "1-pages.mjs", reason: "26 was the old off-by-one", replace: "4-pages.mjs" });
  f.commit("void");
  const l = f.lockOf(), faults = (voids) => chainFaults(f.root, "s1", { ...l, voids }).found.join("\n");
  assert.equal(faults(l.voids), "");
  assert.match(faults([]), /lock voids changed/);
  assert.match(faults([{ ...l.voids[0], reason: "other" }]), /lock voids changed/);
  assert.equal(faults([...l.voids, { file: "3-colour.mjs", reason: "r" }]), "");
  voidCheck(f.root, "s1", { file: "3-colour.mjs", reason: "no colour in the request" });
  f.commit("void 3");
  const r = verify(f.root, "s1");
  assert.deepEqual([r.result, r.rows.map((x) => x.file)], ["pass", ["2-hello.mjs", "4-pages.mjs"]]);
  assert.match(r.report, /^- voided 1-pages\.mjs: replaced by 4-pages\.mjs; reason: 26 was the old off-by-one$/m);
  assert.match(r.report, /^- voided 3-colour\.mjs: no check replaces it; reason: no colour in the request$/m);
}));

test("void: ci runs no voided check, and a replacement that passes at the plan commit is tamper", () => {
  const good = vbody("pages 25"), bad = 'console.log("passes anywhere");\n';
  const forge = (f) => { f.put(`${DIR}/4-pages.mjs`, bad); f.put(LOCK, f.get(LOCK).split(sha(good)).join(sha(bad))); };
  const voided = (f, forged) => {
    f.put(`${DIR}/4-pages.mjs`, good);
    voidCheck(f.root, "s1", { file: "1-pages.mjs", reason: "26 was the old off-by-one", replace: "4-pages.mjs" });
    voidCheck(f.root, "s1", { file: "3-colour.mjs", reason: "no colour in the request" });
    if (forged) forge(f);
    f.commit("void");
    assert.equal(verify(f.root, "s1").result, "pass");
  };
  voidRepo((f) => {
    voided(f, false);
    process.env.VOID_LOG = join(f.root, ".git", "void-log");
    try { assert.equal(ci(f.root, { base: "main" }).result, "pass"); } finally { delete process.env.VOID_LOG; }
    assert.match(f.get(".git/void-log"), /pages 25 ran/);
    assert.doesNotMatch(f.get(".git/void-log"), /pages 26 ran|colour red ran/);
    forge(f);
    f.commit("forge the replacement later");
    assert.equal(verify(f.root, "s1").result, "tamper");
  });
  voidRepo((f) => {
    voided(f, true);
    const r = ci(f.root, { base: "main" });
    assert.equal(r.result, "tamper");
    assert.match(r.report, /tamper: a replacement passes at the plan commit: 4-pages\.mjs/);
  });
});

test("onus void on the command line: refused without --reason; taken in a repository with tests", () => voidRepo((f) => {
  f.put("lib/a.test.mjs", "// a test file\n");
  f.commit("a test file");
  const before = f.get(LOCK);
  assert.match(f.expect(1, "void", "s1", "1-pages.mjs").all, /one line, not empty/);
  assert.equal(f.get(LOCK), before);
  assert.match(f.expect(0, "void", "s1", "acceptance/s1/1-pages.mjs", "--reason", "26 was the old off-by-one").out, /^voided: 1-pages\.mjs, lock \w{12}\./);
}));

test("lock: the cap flags go with the first lock only, not with --add or --confirmed", () => withRepo((f) => {
  plan(f, { "1-check.mjs": body("// a check") });
  f.put("acceptance/s1/2-more.mjs", body("// more", "more"));
  const before = f.get("acceptance/s1/LOCK.json");
  assert.match(f.expect(1, "lock", "s1", "--add", "2-more.mjs", "--max-runs", "50").all, /first lock only/);
  assert.match(f.expect(1, "lock", "s1", "--confirmed", "ok", "--max-minutes", "9").all, /first lock only/);
  assert.equal(f.get("acceptance/s1/LOCK.json"), before);
}));

// The Stop hook with no lock: a turn that /onus started is stopped once.
const prompt = (text) => ({ type: "user", message: { role: "user", content: text } });
const ONUS = prompt('<command-message>onus</command-message>\n<command-name>/onus</command-name>\n<command-args>"add a flag"</command-args>');
const SKILL = { type: "user", isMeta: true, message: { role: "user", content: [{ type: "text", text: "Base directory for this skill: x" }] } };
const RESULT = { type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t", content: "ok" }] } };
const hook = (prompts, input = {}) => withRepo((f) => {
  const transcript = join(f.root, ".git", "t.jsonl");
  writeFileSync(transcript, `${prompts.map((p) => JSON.stringify(p)).join("\n")}\n`);
  const stdin = typeof input === "string" ? input : JSON.stringify({ transcript_path: transcript, stop_hook_active: false, ...input });
  return spawnSync(process.execPath, [CLI, "verify", "--hook"], { cwd: f.root, input: stdin, encoding: "utf8", env: ENV });
});

test("hook: a turn that /onus (or onus:onus) started and stops with no lock is stopped once; other turns pass", () => {
  const r = hook([ONUS, SKILL, RESULT, RESULT]);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /You started \/onus/);
  assert.equal(hook([prompt("<command-name>/onus:onus</command-name>\n<command-args>x</command-args>"), RESULT]).status, 2);
  for (const [prompts, input] of [[[ONUS, RESULT], { stop_hook_active: true }], [[ONUS, RESULT, prompt("now fix the typo in the README"), RESULT]], [[prompt("explain /onus to me"), RESULT]],
    [[ONUS], "{}"], [[ONUS], { transcript_path: "/no/such.jsonl" }], [[ONUS], "not json"]]) assert.equal(hook(prompts, input).status, 0, JSON.stringify(prompts) + input);
});

test("hook: the agent may stop while a lock with --confirm waits for the person, and not after", () => confirmRepo((f) => {
  f.git("checkout", "-q", "-b", "onus/s1");
  f.lock("--confirm");
  f.expect(0, "verify", "--hook");
  f.expect(0, "lock", "s1", "--confirmed", "ok");
  assert.match(f.expect(2, "verify", "--hook").all, /the lock is not in a commit/);
}));

// The PreToolUse guard (onus guard --hook): before the plan commit, an edit tool changes only acceptance/<sprint>/.
const guard = (f, tool, input, { cwd = f.root, env = {} } = {}) => spawnSync(process.execPath, [CLI, "guard", "--hook"], { cwd: f.root, encoding: "utf8", env: { ...ENV, ...env },
  input: typeof input === "string" ? input : JSON.stringify({ cwd, tool_name: tool, tool_input: input }) });

test("guard: on onus/<sprint> before the plan commit, an edit outside acceptance/<sprint>/ is refused with one line; inside it passes", () => withRepo((f) => {
  f.git("checkout", "-q", "-b", "onus/s1");
  for (const [tool, input, cwd] of [["Edit", { file_path: "app.txt" }], ["Write", { file_path: join(f.root, "src/new.js") }], ["MultiEdit", { file_path: "acceptance/s10/1-x.sh" }],
    ["NotebookEdit", { notebook_path: "n.ipynb" }], ["Write", { file_path: "../../app.txt" }, join(f.root, "acceptance/s1")], ["Write", { file_path: "acceptance/s1/../x" }]]) {
    const r = guard(f, tool, input, { cwd });
    assert.equal(r.status, 2, `${tool} ${JSON.stringify(input)}`);
    assert.match(r.stderr, /^onus guard: the plan commit comes first\. [^\n]*\n$/);
  }
  for (const [tool, input] of [["Write", { file_path: "acceptance/s1/1-hello.mjs" }], ["NotebookEdit", { notebook_path: join(f.root, "acceptance/s1/n.ipynb") }], ["NotebookEdit", { file_path: "app.txt" }],
    ["Bash", { command: "echo > app.txt" }], ["Write", { file_path: "/elsewhere/notes.md" }], ["Write", {}]]) {
    const r = guard(f, tool, input);
    assert.deepEqual([r.status, r.stdout, r.stderr], [0, "", ""], `${tool} ${JSON.stringify(input)}`);
  }
  for (const input of ["", "not json", "null", "[]"]) assert.deepEqual([guard(f, null, input).status, guard(f, null, input).stderr], [0, ""]);
  f.put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  f.put("acceptance/s1/1-hello.mjs", body("// app.txt has hello."));
  f.expect(0, "lock", "s1", "--no-tests");
  assert.equal(guard(f, "Edit", { file_path: "app.txt" }).status, 2, "a lock that is in no commit");
  f.commit("plan");
  assert.deepEqual([guard(f, "Edit", { file_path: "app.txt" }).status, guard(f, "Edit", { file_path: "app.txt" }).stderr], [0, ""]);
}));

test("guard: another branch passes; ONUS_SPRINT names the sprint; a cwd that is in no repository passes; onus guard needs --hook", () => withRepo((f) => {
  assert.equal(guard(f, "Edit", { file_path: "app.txt" }).status, 0);
  assert.equal(guard(f, "Edit", { file_path: "app.txt" }, { env: { ONUS_SPRINT: "s2" } }).status, 2);
  assert.equal(guard(f, "Edit", { file_path: "acceptance/s2/1-a.sh" }, { env: { ONUS_SPRINT: "s2" } }).status, 0);
  assert.equal(guard(f, "Edit", { file_path: "x" }, { cwd: "/", env: { ONUS_SPRINT: "s2" } }).status, 0);
  assert.match(f.expect(1, "guard").all, /onus guard --hook/);
}));

test("hooks.json: guard --hook under PreToolUse for the edit tools, verify --hook under Stop", () => {
  const h = JSON.parse(readFileSync(join(import.meta.dirname, "..", "hooks", "hooks.json"), "utf8")).hooks;
  assert.equal(h.PreToolUse[0].matcher, "Edit|Write|MultiEdit|NotebookEdit");
  assert.match(h.PreToolUse[0].hooks[0].command, /onus\.mjs" guard --hook$/);
  assert.match(h.Stop[0].hooks[0].command, /onus\.mjs" verify --hook$/);
});
