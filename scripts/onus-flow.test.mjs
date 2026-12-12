// lock --confirm and --confirmed, onus void, and the Stop hook (onus verify --hook).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { NOT_CONFIRMED, chainFaults, checkSentence, ci, verify, voidCheck } from "./onus.mjs";
import { CLI, ENV, body, plan, repo, withRepo } from "./fixture.mjs";

const DIR = "acceptance/s1";
const sha = (t) => createHash("sha256").update(t).digest("hex");
/** s1 with one check, not locked; `f.lock(...flags)` runs onus lock s1 --no-tests. */
const confirmRepo = (fn) => withRepo((f) => {
  f.put(`${DIR}/REQUEST.md`, "Sprint s1.\n");
  f.put(`${DIR}/1-hello.mjs`, body("// app.txt has hello."));
  return fn(Object.assign(f, { lock: (...flags) => f.onus("lock", "s1", "--no-tests", ...flags), work: (text = "hello\n") => { f.put("app.txt", text); f.commit("work"); } }));
});

test("checkSentence: the first comment lines as one line, with no head line; null when there is none", () => {
  assert.equal(checkSentence("// cwd: lib\n// It says hello.\nimport x from 'y';\n// a later comment\n"), "It says hello.");
  assert.equal(checkSentence("#!/bin/sh\n# env: A=b\n# test: t/a.sh\n# It says hello,\n# and no more.\n\n# not this\necho\n"), "It says hello, and no more.");
  assert.equal(checkSentence("// cwd: lib\nimport x from 'y';\n// a later comment is not the sentence\n"), null);
  assert.equal(checkSentence(""), null);
});

test("with no --confirm: one line of output, no field in the lock, no CONFIRMED.md, and the flow passes", () => confirmRepo((f) => {
  const l = f.lock();
  assert.equal(l.code, 0, l.all);
  assert.match(l.out, /^locked: 1 checks, lock [0-9a-f]{12}\. Commit acceptance\/s1\/ alone, before any work\.\n$/);
  assert.equal("confirm" in f.lockOf(), false);
  f.commit("plan");
  f.work();
  const v = f.onus("verify", "s1", "--base", "main");
  assert.equal(v.code, 0, v.all);
  assert.doesNotMatch(v.out, /confirmed/i);
  assert.equal(f.onus("ci", "--base", "main").code, 0);
}));

test("lock --confirm: the list has each check and the instruction; a CONFIRMED.md that is there goes", () => confirmRepo((f) => {
  f.put(`${DIR}/2-bare.mjs`, body("", "hello"));
  f.put(`${DIR}/CONFIRMED.md`, "- lock: 000000000000\n- words: old\n");
  const l = f.lock("--confirm");
  assert.equal(l.code, 0, l.all);
  assert.equal(f.lockOf().confirm, true);
  assert.equal(f.get(`${DIR}/CONFIRMED.md`), null);
  const rows = l.out.trimEnd().split("\n");
  assert.match(rows[0], /^locked: 2 checks, lock [0-9a-f]{12}\./);
  assert.deepEqual(rows.slice(1, 4), ["The checks, for the person:", "- 1-hello.mjs: app.txt has hello.", "- 2-bare.mjs: (no comment line says what it proves)"]);
  assert.equal(rows.length, 5);
  assert.match(rows[4], /^Show this list to the person and stop: .*`onus lock s1 --confirmed "<the person's words>"`, then make the plan commit\. .*lock again with --confirm\.$/);
}));

test("--confirmed writes CONFIRMED.md and keeps LOCK.json; the report quotes the words of the plan commit", () => confirmRepo((f) => {
  const id = /lock ([0-9a-f]{12})/.exec(f.lock("--confirm").out)[1], lockText = f.get(`${DIR}/LOCK.json`);
  const c = f.onus("lock", "s1", "--confirmed", "  yes, go on ");
  assert.equal(c.code, 0, c.all);
  assert.equal(c.out, `confirmed: lock ${id}, in acceptance/s1/CONFIRMED.md. Commit acceptance/s1/ alone, before any work.\n`);
  assert.match(f.get(`${DIR}/CONFIRMED.md`), new RegExp(`^- lock: ${id}\\n- date: ${new Date().toISOString().slice(0, 10)}\\n- words: yes, go on$`, "m"));
  assert.equal(f.get(`${DIR}/LOCK.json`), lockText);
  f.commit("plan");
  f.work();
  // A CONFIRMED.md that changes after the plan commit is not tamper, and its words are not the ones of the report.
  f.put(`${DIR}/CONFIRMED.md`, f.get(`${DIR}/CONFIRMED.md`).replace("yes, go on", "other words"));
  f.commit("the file changes");
  const v = f.onus("verify", "s1", "--base", "main");
  assert.equal(v.code, 0, v.all);
  assert.match(v.out, /The person confirmed the checks before the work: "yes, go on"/);
  assert.doesNotMatch(v.out, /other words/);
}));

test("--confirmed is refused, with no file: no lock, with --confirm, a lock with no --confirm, two lines, with --add, in a commit", () => confirmRepo((f) => {
  const refused = (re, ...args) => { const r = f.onus("lock", "s1", ...args); assert.equal(r.code, 1, r.all); assert.match(r.all, re); assert.equal(f.get(`${DIR}/CONFIRMED.md`), null); };
  refused(/is not locked: only a lock can be confirmed/, "--confirmed", "ok");
  refused(/go alone/, "--no-tests", "--confirm", "--confirmed", "ok");
  assert.equal(f.get(`${DIR}/LOCK.json`), null);
  assert.equal(f.lock().code, 0);
  refused(/wants no confirmation: it was made with no --confirm/, "--confirmed", "ok");
  rmSync(join(f.root, DIR, "LOCK.json"));
  assert.equal(f.lock("--confirm").code, 0);
  refused(/one line, not empty/, "--confirmed", "ok\ngo");
  refused(/one line, not empty/, "--confirmed", "   ");
  refused(/go alone/, "--confirmed", "ok", "--add", "2-more.mjs");
  refused(/go alone/, "--confirm", "--add", "2-more.mjs");
  f.commit("plan");
  refused(/is in a commit: the plan commit is made/, "--confirmed", "ok");
  f.work();
  const v = f.onus("verify", "s1");
  assert.equal(v.code, 2, v.all);
  assert.equal(v.out.split("\n").filter((l) => l.startsWith("- tamper:")).length, 1);
  assert.match(v.out, new RegExp(`^- tamper: ${NOT_CONFIRMED}: the plan commit [0-9a-f]{7} has no CONFIRMED\\.md that names its lock [0-9a-f]{12} `, "m"));
}));

test("a CONFIRMED.md that names another lock is tamper; the field confirm cannot go out of the lock", () => confirmRepo((f) => {
  f.lock("--confirm");
  f.put(`${DIR}/CONFIRMED.md`, "- lock: 000000000000\n- date: 2026-01-01\n- words: ok\n");
  f.commit("plan");
  f.work();
  assert.match(f.onus("verify", "s1").out, new RegExp(`tamper: ${NOT_CONFIRMED}`));
  const l = f.lockOf();
  delete l.confirm;
  f.put(`${DIR}/LOCK.json`, `${JSON.stringify(l, null, 2)}\n`);
  f.commit("no confirm");
  const v = f.onus("verify", "s1");
  assert.equal(v.code, 2);
  assert.match(v.out, /tamper: the lock changed after the plan commit/);
}));

test("--add and void --replace after a confirmed plan commit need no new confirmation", () => confirmRepo((f) => {
  f.lock("--confirm");
  assert.equal(f.onus("lock", "s1", "--confirmed", "ok").code, 0);
  f.commit("plan");
  f.put(`${DIR}/2-world.mjs`, body("// app.txt has world.", "world"));
  const a = f.onus("lock", "s1", "--add", "2-world.mjs");
  assert.equal(a.code, 0, a.all);
  assert.doesNotMatch(a.out, /for the person/);
  f.commit("add");
  f.put(`${DIR}/3-there.mjs`, body("// app.txt has there.", "there"));
  const v = f.onus("void", "s1", "2-world.mjs", "--reason", "world is not in the request", "--replace", "3-there.mjs");
  assert.equal(v.code, 0, v.all);
  f.commit("void");
  assert.equal(f.lockOf().confirm, true);
  f.work("hello there\n");
  const r = f.onus("verify", "s1", "--base", "main");
  assert.equal(r.code, 0, r.all);
  assert.match(r.out, /The person confirmed the checks before the work: "ok"/);
  const c = f.onus("ci", "--base", "main");
  assert.equal(c.code, 0, c.all);
}));

// onus void. A check that appends "<needs> ran" to $VOID_LOG when it is set.
const vbody = (needs) => `import { appendFileSync, readFileSync } from "node:fs";\nif (process.env.VOID_LOG) appendFileSync(process.env.VOID_LOG, "${needs} ran\\n");\nif (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("no ${needs}"); process.exit(1); }\nconsole.log("has ${needs}");\n`;
/** s1: 1-pages (wrong: "pages 26"), 2-hello (right), 3-colour (wrong). Locked, plan commit, work commit. */
const voidRepo = (fn) => withRepo((f) => {
  plan(f, { "1-pages.mjs": vbody("pages 26"), "2-hello.mjs": vbody("hello"), "3-colour.mjs": vbody("colour red") });
  f.put("app.txt", "hello\npages 25\ncolour blue\n");
  f.commit("work");
  return fn(Object.assign(f, { refused: (options, why) => { const before = f.get(`${DIR}/LOCK.json`); assert.throws(() => voidCheck(f.root, "s1", options), why); assert.equal(f.get(`${DIR}/LOCK.json`), before); } }));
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
  const good = vbody("colour blue");
  f.put(`${DIR}/7-colour.mjs`, good);
  assert.equal(voidCheck(f.root, "s1", at("7-colour.mjs")).replace, "7-colour.mjs");
  const l = f.lockOf();
  assert.deepEqual([l.files["7-colour.mjs"], l.files["3-colour.mjs"]], [sha(good), sha(vbody("colour red"))]);
  assert.deepEqual([l.voids[0].file, l.voids[0].reason, l.voids[0].replace, l.voids[0].failExit], ["3-colour.mjs", "no colour in the request", "7-colour.mjs", 1]);
  // A check that passes now (it depends on the clock) is voided only with a replacement.
  f.refused({ file: "2-hello.mjs", reason: "clock" }, /passes now.*--replace/);
  f.put(`${DIR}/8-pages.mjs`, vbody("pages 25"));
  voidCheck(f.root, "s1", { file: "2-hello.mjs", reason: "clock", replace: "8-pages.mjs" });
  assert.equal(f.lockOf().voids[1].voidExit, 0);
  f.commit("voids");
  const r = verify(f.root, "s1");
  assert.equal(r.result, "fail");
  assert.deepEqual(r.rows.map((x) => x.file), ["1-pages.mjs", "7-colour.mjs", "8-pages.mjs"]);
}));

test("void: the lock chain keeps each void; verify does not run a voided check; the report lists each void", () => voidRepo((f) => {
  f.put(`${DIR}/4-pages.mjs`, vbody("pages 25"));
  voidCheck(f.root, "s1", { file: "1-pages.mjs", reason: "26 was the old off-by-one", replace: "4-pages.mjs" });
  f.commit("void");
  const l = f.lockOf();
  assert.deepEqual(chainFaults(f.root, "s1", l).found, []);
  assert.match(chainFaults(f.root, "s1", { ...l, voids: [] }).found.join("\n"), /lock voids changed/);
  assert.match(chainFaults(f.root, "s1", { ...l, voids: [{ ...l.voids[0], reason: "other" }] }).found.join("\n"), /lock voids changed/);
  assert.deepEqual(chainFaults(f.root, "s1", { ...l, voids: [...l.voids, { file: "3-colour.mjs", reason: "r" }] }).found, []);
  voidCheck(f.root, "s1", { file: "3-colour.mjs", reason: "no colour in the request" });
  f.commit("void 3");
  const r = verify(f.root, "s1");
  assert.equal(r.result, "pass");
  assert.deepEqual(r.rows.map((x) => x.file), ["2-hello.mjs", "4-pages.mjs"]);
  assert.match(r.report, /^- voided 1-pages\.mjs: replaced by 4-pages\.mjs; reason: 26 was the old off-by-one$/m);
  assert.match(r.report, /^- voided 3-colour\.mjs: no check replaces it; reason: no colour in the request$/m);
}));

test("void: ci runs no voided check, and a replacement that passes at the plan commit is tamper", () => {
  const good = vbody("pages 25"), bad = 'console.log("passes anywhere");\n';
  const voided = (f, forge) => {
    f.put(`${DIR}/4-pages.mjs`, good);
    voidCheck(f.root, "s1", { file: "1-pages.mjs", reason: "26 was the old off-by-one", replace: "4-pages.mjs" });
    voidCheck(f.root, "s1", { file: "3-colour.mjs", reason: "no colour in the request" });
    if (forge) { f.put(`${DIR}/4-pages.mjs`, bad); f.put(`${DIR}/LOCK.json`, f.get(`${DIR}/LOCK.json`).split(sha(good)).join(sha(bad))); }
    f.commit("void");
    assert.equal(verify(f.root, "s1").result, "pass");
  };
  voidRepo((f) => {
    voided(f, false);
    const log = join(f.root, ".git", "void-log");
    process.env.VOID_LOG = log;
    let r;
    try { r = ci(f.root, { base: "main" }); } finally { delete process.env.VOID_LOG; }
    assert.equal(r.result, "pass", r.report);
    const ran = f.get(".git/void-log");
    assert.match(ran, /pages 25 ran/);
    assert.doesNotMatch(ran, /pages 26 ran|colour red ran/);
    f.put(`${DIR}/4-pages.mjs`, bad);
    f.put(`${DIR}/LOCK.json`, f.get(`${DIR}/LOCK.json`).split(sha(good)).join(sha(bad)));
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
  const before = f.get(`${DIR}/LOCK.json`);
  const no = f.onus("void", "s1", "1-pages.mjs");
  assert.equal(no.code, 1);
  assert.match(no.all, /one line, not empty/);
  assert.equal(f.get(`${DIR}/LOCK.json`), before);
  const ok = f.onus("void", "s1", "acceptance/s1/1-pages.mjs", "--reason", "26 was the old off-by-one");
  assert.equal(ok.code, 0, ok.all);
  assert.match(ok.out, /^voided: 1-pages\.mjs, lock \w{12}\./);
}));

// The Stop hook with no lock: a turn that /onus started is stopped once.
const prompt = (text) => ({ type: "user", message: { role: "user", content: text } });
const ONUS_PROMPT = prompt('<command-message>onus</command-message>\n<command-name>/onus</command-name>\n<command-args>"add a flag"</command-args>');
const SKILL = { type: "user", isMeta: true, message: { role: "user", content: [{ type: "text", text: "Base directory for this skill: x" }] } };
const RESULT = { type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t", content: "ok" }] } };
function hook(prompts, input = {}) {
  const f = repo();
  try {
    const transcript = join(f.root, ".git", "t.jsonl");
    writeFileSync(transcript, `${prompts.map((p) => JSON.stringify(p)).join("\n")}\n`);
    const stdin = typeof input === "string" ? input : JSON.stringify({ transcript_path: transcript, stop_hook_active: false, ...input });
    return spawnSync(process.execPath, [CLI, "verify", "--hook"], { cwd: f.root, input: stdin, encoding: "utf8", env: ENV });
  } finally { f.done(); }
}

test("hook: a turn that /onus (or onus:onus) started and stops with no lock is stopped once", () => {
  const r = hook([ONUS_PROMPT, SKILL, RESULT, RESULT]);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /You started \/onus/);
  assert.equal(hook([ONUS_PROMPT, RESULT], { stop_hook_active: true }).status, 0, "the second stop of the turn passes");
  assert.equal(hook([prompt("<command-name>/onus:onus</command-name>\n<command-args>x</command-args>"), RESULT]).status, 2);
});

test("hook: another prompt, no input, no transcript or input that is not JSON passes", () => {
  assert.equal(hook([ONUS_PROMPT, RESULT, prompt("now fix the typo in the README"), RESULT]).status, 0);
  assert.equal(hook([prompt("explain /onus to me"), RESULT]).status, 0);
  assert.equal(hook([ONUS_PROMPT], "{}").status, 0);
  assert.equal(hook([ONUS_PROMPT], { transcript_path: "/no/such.jsonl" }).status, 0);
  assert.equal(hook([ONUS_PROMPT], "not json").status, 0);
});

test("hook: the agent may stop while a lock with --confirm waits for the person, and not after", () => confirmRepo((f) => {
  f.git("checkout", "-q", "-b", "onus/s1");
  f.lock("--confirm");
  assert.equal(f.onus("verify", "--hook").code, 0);
  f.onus("lock", "s1", "--confirmed", "ok");
  const h = f.onus("verify", "--hook");
  assert.equal(h.code, 2, h.all);
  assert.match(h.all, /the lock is not in a commit/);
}));
