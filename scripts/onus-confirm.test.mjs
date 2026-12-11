// `onus lock <sprint> --confirm` and `--confirmed "<words>"` (onus-more.mjs): the person looks at the list of the
// checks one time, before the plan commit. Each rule has a test here: no flag is as before, the list, the refusals,
// the tamper line, `--add` and `--void` after a confirmation, the Stop hook, and the evidence.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkSentence, confirmation, NOT_CONFIRMED, waitsForPerson } from "./onus-more.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const DIR = "acceptance/s1";
// A check that passes when app.txt holds `needs`; `head`: its first lines.
const body = (head, needs = "hello") => `${head}\nimport { readFileSync } from "node:fs";\nif (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("no ${needs}"); process.exit(1); }\nconsole.log("has ${needs}");\n`;

/** A repository on the branch `work` with app.txt and the sprint s1 with one check, not locked. */
function fixture(run) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-confirm-test-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  const get = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const onus = (...args) => { const r = spawnSync("node", [CLI, ...args], { cwd: root, encoding: "utf8", env: ENV, input: "" }); return { exit: r.status, out: r.stdout, all: `${r.stdout}${r.stderr}` }; };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put(`${DIR}/REQUEST.md`, "Sprint s1.\n");
  put(`${DIR}/1-hello.mjs`, body("// level: surface\n// app.txt has hello."));
  const f = { root, git, put, commit, get, onus, lock: (...flags) => onus("lock", "s1", "--no-tests", ...flags), work: (text = "hello\n") => { put("app.txt", text); commit("work"); } };
  try { run(f); } finally { rmSync(root, { recursive: true, force: true }); }
}

test("checkSentence: the first comment lines as one line, with no head line; null when there is none", () => {
  assert.equal(checkSentence("// level: surface\n// cwd: lib\n// It says hello.\nimport x from 'y';\n// a later comment\n"), "It says hello.");
  assert.equal(checkSentence("#!/bin/sh\n# level: test\n# env: A=b\n# test: t/a.sh\n# It says hello,\n# and no more.\n\n# not this\necho\n"), "It says hello, and no more.");
  assert.equal(checkSentence("// level: surface\nimport x from 'y';\n// a later comment is not the sentence\n"), null);
  assert.equal(checkSentence("#!/bin/sh\n# level: test\necho ok\n"), null);
  assert.equal(checkSentence(""), null);
});

test("confirmation: the fields of a CONFIRMED.md; null with no lock or no words", () => {
  assert.deepEqual(confirmation("# Confirmed\n\n- lock: abc\n- date: 2026-01-02\n- words: ok, go\n"), { lock: "abc", date: "2026-01-02", words: "ok, go" });
  assert.equal(confirmation("- lock: abc\n- words: \n"), null);
  assert.equal(confirmation("- words: ok\n"), null);
  assert.equal(confirmation(null), null);
});

test("with no --confirm, all is as before: one line of output, no field in the lock, no CONFIRMED.md, no new rule", () => fixture((f) => {
  const l = f.lock();
  assert.equal(l.exit, 0, l.all);
  assert.match(l.out, /^locked: 1 checks, lock [0-9a-f]{12}\. Commit acceptance\/s1\/ alone, before any work\.\n$/);
  assert.equal("confirm" in JSON.parse(f.get(`${DIR}/LOCK.json`)), false);
  assert.equal(f.get(`${DIR}/CONFIRMED.md`), null);
  assert.equal(waitsForPerson(f.root, "s1"), false);
  f.commit("plan");
  f.work();
  const v = f.onus("verify", "s1", "--base", "main");
  assert.equal(v.exit, 0, v.all);
  assert.doesNotMatch(f.get("evidence/s1.md"), /confirmed/i);
  f.commit("evidence");
  assert.equal(f.onus("ci", "--base", "main").exit, 0);
}));

test("lock --confirm: the lock states confirm, and the list has each check, what it lacks, COVERAGE.md and the instruction", () => fixture((f) => {
  f.put(`${DIR}/2-bare.mjs`, body("// level: structure", "hello"));
  f.put(`${DIR}/COVERAGE.md`, "# Coverage\n- not covered: The colour.\n- not verified: The speed.\nother text\n");
  const l = f.lock("--confirm");
  assert.equal(l.exit, 0, l.all);
  assert.equal(JSON.parse(f.get(`${DIR}/LOCK.json`)).confirm, true);
  const rows = l.out.trimEnd().split("\n");
  assert.match(rows[0], /^locked: 2 checks, lock [0-9a-f]{12}\./);
  assert.deepEqual(rows.slice(1, 7), [
    "The checks, for the person:",
    "- 1-hello.mjs (surface): app.txt has hello.",
    "- 2-bare.mjs (structure): (no comment line says what it proves)",
    "No check proves these (COVERAGE.md):",
    "- not covered: The colour.",
    "- not verified: The speed.",
  ]);
  assert.equal(rows.length, 8);
  assert.match(rows[7], /^Show this list to the person and stop: .*`onus lock s1 --confirmed "<the person's words>"`, then make the plan commit\. .*lock again with --confirm\.$/);
}));

test("lock --confirm with no COVERAGE.md says so; a CONFIRMED.md that is there goes", () => fixture((f) => {
  f.put(`${DIR}/CONFIRMED.md`, "- lock: 000000000000\n- words: old\n");
  const l = f.lock("--confirm");
  assert.equal(l.exit, 0, l.all);
  assert.match(l.out, /\nCOVERAGE\.md has no line for a sentence that no check proves\.\n/);
  assert.equal(f.get(`${DIR}/CONFIRMED.md`), null);
}));

test("--confirmed writes CONFIRMED.md with the id, the date and the words, and LOCK.json stays; then the flow passes and the evidence has the words", () => fixture((f) => {
  const id = /lock ([0-9a-f]{12})/.exec(f.lock("--confirm").out)[1], lockText = f.get(`${DIR}/LOCK.json`);
  assert.equal(waitsForPerson(f.root, "s1"), true);
  const c = f.onus("lock", "s1", "--confirmed", "  yes, go on ");
  assert.equal(c.exit, 0, c.all);
  assert.equal(c.out, `confirmed: lock ${id}, in acceptance/s1/CONFIRMED.md. Commit acceptance/s1/ alone, before any work.\n`);
  assert.deepEqual(confirmation(f.get(`${DIR}/CONFIRMED.md`)), { lock: id, date: new Date().toISOString().slice(0, 10), words: "yes, go on" });
  assert.equal(f.get(`${DIR}/LOCK.json`), lockText);
  assert.equal(waitsForPerson(f.root, "s1"), false);
  f.commit("plan");
  f.work();
  // A CONFIRMED.md that changes after the plan commit is not tamper, and its words are not the words of the evidence.
  f.put(`${DIR}/CONFIRMED.md`, f.get(`${DIR}/CONFIRMED.md`).replace("yes, go on", "other words"));
  f.commit("the file changes");
  const v = f.onus("verify", "s1", "--base", "main");
  assert.equal(v.exit, 0, v.all);
  assert.match(f.get("evidence/s1.md"), /^The person confirmed the checks before the work: "yes, go on" \(`acceptance\/s1\/CONFIRMED\.md` in the plan commit; no script sees who wrote the words\)\.$/m);
  assert.doesNotMatch(f.get("evidence/s1.md"), /other words/);
}));

test("--confirmed is refused, with no file: two lines, no lock, a lock with no --confirm, a lock in a commit, with --confirm, with --add or --void", () => fixture((f) => {
  const refused = (re, ...args) => { const r = f.onus("lock", "s1", ...args); assert.equal(r.exit, 1, r.all); assert.match(r.all, re); assert.equal(f.get(`${DIR}/CONFIRMED.md`), null); };
  refused(/is not locked: only a lock can be confirmed/, "--confirmed", "ok");
  refused(/go alone/, "--no-tests", "--confirm", "--confirmed", "ok");
  assert.equal(f.get(`${DIR}/LOCK.json`), null);
  assert.equal(f.lock().exit, 0);
  refused(/wants no confirmation: it was made with no --confirm/, "--confirmed", "ok");
  rmSync(join(f.root, DIR, "LOCK.json"));
  assert.equal(f.lock("--confirm").exit, 0);
  refused(/one line, not empty/, "--confirmed", "ok\ngo");
  refused(/one line, not empty/, "--confirmed", "   ");
  refused(/go alone/, "--confirmed", "ok", "--add", "2-more.mjs");
  refused(/go alone/, "--confirm", "--add", "2-more.mjs");
  refused(/go alone/, "--confirm", "--void", "1-hello.mjs", "--reason", "wrong");
  f.commit("plan");
  refused(/is in a commit: the plan commit is made/, "--confirmed", "ok");
  f.work();
  const v = f.onus("verify", "s1");
  assert.equal(v.exit, 2, v.all);
  assert.equal(v.all.split("\n").filter((l) => l.startsWith("tamper:")).length, 1);
  assert.match(v.all, new RegExp(`^tamper: ${NOT_CONFIRMED}: the plan commit [0-9a-f]{7} has no CONFIRMED\\.md that names its lock [0-9a-f]{12} `, "m"));
}));

test("a CONFIRMED.md that names another lock is tamper; the field confirm cannot go out of the lock after the plan commit", () => fixture((f) => {
  f.lock("--confirm");
  f.put(`${DIR}/CONFIRMED.md`, "- lock: 000000000000\n- date: 2026-01-01\n- words: ok\n");
  f.commit("plan");
  f.work();
  assert.match(f.onus("verify", "s1").all, new RegExp(`tamper: ${NOT_CONFIRMED}`));
  const lock = JSON.parse(f.get(`${DIR}/LOCK.json`));
  delete lock.confirm;
  f.put(`${DIR}/LOCK.json`, `${JSON.stringify(lock, null, 2)}\n`);
  f.commit("no confirm");
  const v = f.onus("verify", "s1");
  assert.equal(v.exit, 2);
  assert.match(v.all, /tamper: the lock changed after the plan commit/);
}));

test("--add and --void --replace after a confirmed plan commit need no new confirmation", () => fixture((f) => {
  f.lock("--confirm");
  assert.equal(f.onus("lock", "s1", "--confirmed", "ok").exit, 0);
  f.commit("plan");
  f.put(`${DIR}/2-world.mjs`, body("// level: surface\n// app.txt has world.", "world"));
  const a = f.onus("lock", "s1", "--add", "2-world.mjs");
  assert.equal(a.exit, 0, a.all);
  assert.doesNotMatch(a.out, /for the person/);
  f.commit("add");
  f.put(`${DIR}/3-there.mjs`, body("// level: surface\n// app.txt has there.", "there"));
  const v = f.onus("lock", "s1", "--void", "2-world.mjs", "--reason", "world is not in the request", "--replace", "3-there.mjs");
  assert.equal(v.exit, 0, v.all);
  f.commit("void");
  assert.equal(JSON.parse(f.get(`${DIR}/LOCK.json`)).confirm, true);
  f.work("hello there\n");
  const r = f.onus("verify", "s1", "--base", "main");
  assert.equal(r.exit, 0, r.all);
  assert.match(f.get("evidence/s1.md"), /The person confirmed the checks before the work: "ok"/);
  f.commit("evidence");
  const c = f.onus("ci", "--base", "main");
  assert.equal(c.exit, 0, c.all);
}));

test("the Stop hook lets the agent stop while a lock with --confirm waits for the person, and not after", () => fixture((f) => {
  f.git("checkout", "-q", "-b", "onus/s1");
  f.lock("--confirm");
  assert.equal(f.onus("verify", "--hook").exit, 0);
  f.onus("lock", "s1", "--confirmed", "ok");
  const h = f.onus("verify", "--hook");
  assert.equal(h.exit, 2, h.all);
  assert.match(h.all, /the lock is not in a commit/);
}));
