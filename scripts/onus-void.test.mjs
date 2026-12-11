// `onus lock <sprint> --void <file> --reason "<text>" [--replace <file>]` (onus-more.mjs): a locked check with a wrong
// assertion goes out of the run. Each rule of the void has a test here: the reason, the failing check, the
// replacement (new, its level, it fails at the plan commit), the lock chain, verify, the evidence, brief and ci.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { lock, verify } from "./onus.mjs";
import { chainFaults, ci, levelFault, liveChecks, voidCheck, voidLines } from "./onus-more.mjs";
import { brief } from "./onus-lead.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const sha = (t) => createHash("sha256").update(t).digest("hex");
// A check that appends "<needs> ran" to $VOID_LOG when it is set.
const body = (level, needs) => `// level: ${level}\nimport { appendFileSync, readFileSync } from "node:fs";\nif (process.env.VOID_LOG) appendFileSync(process.env.VOID_LOG, "${needs} ran\\n");\nif (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("no ${needs}"); process.exit(1); }\nconsole.log("has ${needs}");\n`;

/** Sprint s1: 1-pages (wrong: "pages 26"), 2-hello (right), 3-colour (wrong, level test). Locked, plan commit, work commit. */
function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-void-test-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  const lockText = () => readFileSync(join(root, "acceptance/s1/LOCK.json"), "utf8");
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put("acceptance/s1/1-pages.mjs", body("surface", "pages 26"));
  put("acceptance/s1/2-hello.mjs", body("surface", "hello"));
  put("acceptance/s1/3-colour.mjs", body("test", "colour red"));
  lock(root, "s1");
  commit("plan: s1");
  put("app.txt", "hello\npages 25\ncolour blue\n");
  commit("work");
  const onus = (...args) => spawnSync("node", [CLI, ...args], { cwd: root, encoding: "utf8", env: ENV });
  return { root, git, put, commit, lockText, onus, done: () => rmSync(root, { recursive: true, force: true }) };
}

/** voidCheck must refuse, with a Stop that matches `why`, and leave LOCK.json as it was. */
function refused(f, options, why) {
  const before = f.lockText();
  assert.throws(() => voidCheck(f.root, "s1", options), why);
  assert.equal(f.lockText(), before, "a refused void does not change the lock");
}

test("--void: the level of a replacement is the level of the voided check or a stronger one", () => {
  assert.equal(levelFault("test", "surface"), null);
  assert.equal(levelFault("test", "test"), null);
  assert.match(levelFault("test", "structure"), /weaker/);
  assert.match(levelFault("surface", null), /no level/);
  assert.equal(levelFault(null, "structure"), null, "a voided check with no level asks for no level");
});

test("--void: refused with no reason, an empty reason or a reason of two lines", () => {
  const f = fixture();
  try {
    for (const reason of [null, "", "   ", "one\ntwo"]) refused(f, { file: "1-pages.mjs", reason }, /one line, not empty/);
  } finally { f.done(); }
});

test("--void: only a locked check that fails now, and is not voided yet", () => {
  const f = fixture();
  try {
    refused(f, { file: "2-hello.mjs", reason: "r" }, /passes now/);
    f.put("acceptance/s1/9-other.mjs", "process.exit(1);\n");
    refused(f, { file: "9-other.mjs", reason: "r" }, /not a locked check/);
    voidCheck(f.root, "s1", { file: "1-pages.mjs", reason: "26 was the old off-by-one" });
    refused(f, { file: "1-pages.mjs", reason: "again" }, /voided already/);
  } finally { f.done(); }
});

test("--void --replace: a new check, of the same or a stronger level, that fails at the plan commit", () => {
  const f = fixture();
  try {
    const at = (file) => ({ file: "3-colour.mjs", reason: "no colour in the request", replace: file });
    refused(f, at("1-pages.mjs"), /locked already/);
    refused(f, at("8-none.mjs"), /not a check file/);
    f.put("acceptance/s1/5-weak.mjs", body("structure", "colour blue"));
    refused(f, at("5-weak.mjs"), /weaker than test/);
    f.put("acceptance/s1/6-early.mjs", '// level: test\nimport { readFileSync } from "node:fs";\nreadFileSync("acceptance/s1/REQUEST.md");\nconsole.log("there");\n');
    refused(f, at("6-early.mjs"), /passes at the plan commit/);
    const good = body("surface", "colour blue");
    f.put("acceptance/s1/7-colour.mjs", good);
    const r = voidCheck(f.root, "s1", at("7-colour.mjs"));
    assert.equal(r.replace, "7-colour.mjs");
    const l = JSON.parse(f.lockText());
    assert.equal(l.files["7-colour.mjs"], sha(good), "the lock holds the hash of the replacement");
    assert.equal(l.files["3-colour.mjs"], sha(body("test", "colour red")), "the voided file stays in the lock with its hash");
    assert.deepEqual([l.voids[0].file, l.voids[0].reason, l.voids[0].replace], ["3-colour.mjs", "no colour in the request", "7-colour.mjs"]);
    assert.equal(l.voids[0].failExit, 1, "the run of the replacement at the plan commit is kept");
    assert.deepEqual(liveChecks(l).map((c) => c.file), ["1-pages.mjs", "2-hello.mjs", "7-colour.mjs"], "the voided check does not run; the replacement does");
    assert.deepEqual(voidLines(l), ["## Voided checks", "", "- voided 3-colour.mjs: replaced by 7-colour.mjs; reason: no colour in the request", ""]);
    assert.deepEqual(voidLines({ checks: [], added: [] }), [], "a lock with no void has no part");
  } finally { f.done(); }
});

test("--void --replace: a check that passes now is replaced, with the same rules for the replacement", () => {
  const f = fixture();
  try {
    const at = (file) => ({ file: "2-hello.mjs", reason: "it depends on the clock", replace: file });
    refused(f, { file: "2-hello.mjs", reason: "it depends on the clock" }, /passes now.*--replace/);
    f.put("acceptance/s1/5-weak.mjs", body("structure", "hello"));
    refused(f, at("5-weak.mjs"), /weaker than surface/);
    f.put("acceptance/s1/7-pages.mjs", body("surface", "pages 25"));
    const r = voidCheck(f.root, "s1", at("7-pages.mjs"));
    assert.equal(r.replace, "7-pages.mjs");
    const l = JSON.parse(f.lockText());
    assert.deepEqual([l.voids[0].file, l.voids[0].replace, l.voids[0].voidExit], ["2-hello.mjs", "7-pages.mjs", 0], "the void keeps that the check passed");
    assert.deepEqual(liveChecks(l).map((c) => c.file), ["1-pages.mjs", "3-colour.mjs", "7-pages.mjs"]);
  } finally { f.done(); }
});

test("--void: the lock chain keeps each void; removing or changing one is tamper", () => {
  const f = fixture();
  try {
    voidCheck(f.root, "s1", { file: "1-pages.mjs", reason: "26 was the old off-by-one" });
    f.commit("void");
    const l = JSON.parse(f.lockText());
    assert.deepEqual(chainFaults(f.root, "s1", l).found, []);
    assert.match(chainFaults(f.root, "s1", { ...l, voids: [] }).found.join("\n"), /lock voids changed/);
    assert.match(chainFaults(f.root, "s1", { ...l, voids: [{ ...l.voids[0], reason: "other" }] }).found.join("\n"), /lock voids changed/);
    assert.deepEqual(chainFaults(f.root, "s1", { ...l, voids: [...l.voids, { file: "3-colour.mjs", reason: "r" }] }).found, [], "a new void after the earlier ones continues the chain");
  } finally { f.done(); }
});

test("--void: verify does not run or count a voided check; the evidence and brief list each void", () => {
  const f = fixture();
  try {
    f.put("acceptance/s1/4-pages.mjs", body("surface", "pages 25"));
    voidCheck(f.root, "s1", { file: "1-pages.mjs", reason: "26 was the old off-by-one", replace: "4-pages.mjs" });
    voidCheck(f.root, "s1", { file: "3-colour.mjs", reason: "no colour in the request" });
    f.commit("void");
    const r = verify(f.root, "s1");
    assert.equal(r.result, "pass");
    assert.deepEqual(r.rows.map((x) => x.file), ["2-hello.mjs", "4-pages.mjs"]);
    const ev = readFileSync(join(f.root, "evidence/s1.md"), "utf8");
    assert.match(ev, /^- voided 1-pages\.mjs: replaced by 4-pages\.mjs; reason: 26 was the old off-by-one$/m);
    assert.match(ev, /^- voided 3-colour\.mjs: no check replaces it; reason: no colour in the request$/m);
    const page = brief(f.root, "s1").join("\n");
    assert.doesNotMatch(page, /passed, safe to merge/);
    assert.match(page, /passed, look at 2 things first/);
    assert.match(page, /- voided 1-pages\.mjs/);
  } finally { f.done(); }
});

test("--void: ci runs no voided check, and a replacement that passes at the plan commit is tamper", () => {
  const good = body("surface", "pages 25"), bad = '// level: surface\nconsole.log("passes anywhere");\n';
  const voided = (forge) => {
    const f = fixture();
    f.put("acceptance/s1/4-pages.mjs", good);
    voidCheck(f.root, "s1", { file: "1-pages.mjs", reason: "26 was the old off-by-one", replace: "4-pages.mjs" });
    voidCheck(f.root, "s1", { file: "3-colour.mjs", reason: "no colour in the request" });
    if (forge) {
      f.put("acceptance/s1/4-pages.mjs", bad);
      f.put("acceptance/s1/LOCK.json", f.lockText().split(sha(good)).join(sha(bad)));
    }
    f.commit("void");
    assert.equal(verify(f.root, "s1").result, "pass", "verify at the head does not run the replacement at the plan commit");
    f.commit("evidence");
    return f;
  };
  const gate = (f) => { const out = []; return { result: ci(f.root, { base: "main", say: (l) => out.push(l) }).result, out: out.join("\n") }; };
  const f = voided(false), g = voided(true);
  try {
    const log = join(f.root, ".git", "void-log");
    process.env.VOID_LOG = log;
    let honest;
    try { honest = gate(f); } finally { delete process.env.VOID_LOG; }
    assert.equal(honest.result, "pass", honest.out);
    const ran = readFileSync(log, "utf8");
    assert.match(ran, /pages 25 ran/, "ci runs the replacement");
    assert.doesNotMatch(ran, /pages 26 ran|colour red ran/, "ci runs no voided check, at the head or in the copy of the plan commit");
    f.put("acceptance/s1/4-pages.mjs", bad);
    f.put("acceptance/s1/LOCK.json", f.lockText().split(sha(good)).join(sha(bad)));
    f.commit("forge the replacement later");
    assert.equal(verify(f.root, "s1").result, "tamper", "a later lock that changes the hash of a replacement is tamper at once");
    const forged = gate(g);
    assert.equal(forged.result, "tamper");
    assert.match(forged.out, /tamper: a replacement passes at the plan commit: 4-pages\.mjs/);
  } finally { f.done(); g.done(); }
});

test("onus lock --void on the command line: refused without --reason; taken in a repository with tests, with no --tests", () => {
  const f = fixture();
  try {
    f.put("lib/a.test.mjs", "// a test file of the project\n");
    f.commit("a test file");
    const before = f.lockText();
    const no = f.onus("lock", "s1", "--void", "1-pages.mjs");
    assert.equal(no.status, 1);
    assert.match(no.stderr, /one line, not empty/);
    assert.equal(f.lockText(), before);
    const ok = f.onus("lock", "s1", "--void", "acceptance/s1/1-pages.mjs", "--reason", "26 was the old off-by-one");
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /^voided: 1-pages\.mjs, lock \w{12}\./);
  } finally { f.done(); }
});
