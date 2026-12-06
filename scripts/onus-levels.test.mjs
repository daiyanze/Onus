import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { LEVELS, levelLines, statedLevel } from "./onus-more.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && !k.startsWith("NODE_TEST")));
const LOCK = "acceptance/s1/LOCK.json";
/** A shell check that passes when app.txt has `word`; with `level`, its second line states it. */
const check = (word, level = null) => `#!/bin/sh\n${level ? `# level: ${level}\n` : ""}grep -q ${word} app.txt && echo "app.txt says ${word}"\n`;

/** A repository with app.txt on main, the branch work, and acceptance/s1/REQUEST.md. Gives `body` the helpers. */
function withRepo(body) {
  const root = mkdtempSync(join(tmpdir(), "onus-levels-"));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const read = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : "");
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "--no-gpg-sign", "-m", message); };
  const onus = (...args) => { const r = spawnSync("node", [CLI, ...args], { cwd: root, encoding: "utf8", env: ENV }); return { code: r.status, all: `${r.stdout}${r.stderr}` }; };
  try {
    git("init", "-q", "-b", "main");
    git("config", "user.email", "t@example.com");
    git("config", "user.name", "t");
    put("app.txt", "empty\n");
    commit("base");
    git("checkout", "-q", "-b", "work");
    put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
    body({ root, git, put, read, commit, onus });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("level: a check states it in its first lines, as a comment of its language", () => {
  assert.equal(statedLevel("#!/bin/sh\n# level: surface\necho hi\n"), "surface");
  assert.equal(statedLevel("// level: Test\nimport x from 'y';\n"), "test");
  assert.equal(statedLevel("#!/usr/bin/env python3\n# a check\n#  level:structure\n"), "structure");
  assert.equal(statedLevel("echo hi\n"), null);
  assert.equal(statedLevel("1\n2\n3\n4\n5\n// level: test\n"), null, "after the first 5 lines it is not a level line");
  assert.equal(statedLevel("# level: fast\n"), "fast");
  assert.deepEqual(LEVELS, ["surface", "test", "structure"]);
});

test("level: onus lock refuses a check with no level, or a word that is not a level, and names only that check", () => {
  withRepo(({ put, onus, read }) => {
    put("acceptance/s1/1-hello.sh", check("hello", "surface"));
    put("acceptance/s1/2-bye.sh", check("bye"));
    let r = onus("lock", "s1", "--no-tests");
    assert.notEqual(r.code, 0);
    assert.match(r.all, /2-bye\.sh is refused: it states no level/);
    assert.doesNotMatch(r.all, /1-hello\.sh/);
    assert.equal(read(LOCK), "");
    put("acceptance/s1/2-bye.sh", check("bye", "fast"));
    r = onus("lock", "s1", "--no-tests");
    assert.match(r.all, /2-bye\.sh is refused: "fast" is not a level/);
    assert.equal(read(LOCK), "");
    put("acceptance/s1/2-bye.sh", check("bye", "test"));
    put("acceptance/s1/3-yes.sh", check("yes", "structure"));
    r = onus("lock", "s1", "--no-tests");
    assert.equal(r.code, 0, r.all);
  });
});

test("level: onus lock --add refuses a check with no level and leaves the lock as it was", () => {
  withRepo(({ put, onus, read, commit }) => {
    put("acceptance/s1/1-hello.sh", check("hello", "test"));
    assert.equal(onus("lock", "s1", "--no-tests").code, 0);
    commit("plan: s1");
    const before = read(LOCK);
    put("acceptance/s1/2-bye.sh", check("bye"));
    const r = onus("lock", "s1", "--add", "acceptance/s1/2-bye.sh");
    assert.notEqual(r.code, 0);
    assert.match(r.all, /2-bye\.sh is refused: it states no level/);
    assert.equal(read(LOCK), before, "no lock change, and no dropped count");
    put("acceptance/s1/2-bye.sh", check("bye", "surface"));
    assert.equal(onus("lock", "s1", "--add", "2-bye.sh").code, 0);
  });
});

test("level: an old lock with no level stays valid; a check with a level added to it gives no tamper", () => {
  withRepo(({ put, onus, read, commit }) => {
    put("acceptance/s1/1-hello.sh", check("hello"));
    const hash = (f) => createHash("sha256").update(read(`acceptance/s1/${f}`)).digest("hex");
    put(LOCK, `${JSON.stringify({ version: 1, sprint: "s1", request: "Sprint s1.", tests: null, files: { "1-hello.sh": hash("1-hello.sh"), "REQUEST.md": hash("REQUEST.md") }, checks: [{ file: "1-hello.sh", failExit: 1, failOutput: "" }], added: [] }, null, 2)}\n`);
    commit("plan: s1, an old lock");
    put("app.txt", "hello\n");
    commit("work");
    let r = onus("verify", "s1", "--base", "main");
    assert.equal(r.code, 0, r.all);
    assert.doesNotMatch(read("evidence/s1.md"), /stated by the author/, "no level line when no check states a level");
    put("acceptance/s1/2-bye.sh", check("bye", "structure"));
    assert.equal(onus("lock", "s1", "--add", "2-bye.sh").code, 0);
    commit("add a check");
    put("app.txt", "hello bye\n");
    commit("more work");
    r = onus("verify", "s1", "--base", "main");
    assert.equal(r.code, 0, r.all);
    assert.doesNotMatch(r.all, /tamper/);
    assert.match(read("evidence/s1.md"), /Levels: 0 surface, 0 test, 1 structure, 1 with no level \(locked before the rule\) \(stated by the author/);
  });
});

test("level: the evidence gives the count of each level, stated by the author, next to the result line", () => {
  withRepo(({ put, onus, read, commit }) => {
    put("acceptance/s1/1-a.sh", check("aaa", "surface"));
    put("acceptance/s1/2-b.sh", check("bbb", "test"));
    put("acceptance/s1/3-c.sh", check("ccc", "structure"));
    assert.equal(onus("lock", "s1", "--no-tests").code, 0);
    commit("plan: s1");
    put("app.txt", "aaa bbb ccc\n");
    commit("work");
    assert.equal(onus("verify", "s1", "--base", "main").code, 0);
    const head = read("evidence/s1.md").split(/^## /m)[0];
    assert.match(head, /^\*\*pass\*\* · 3 of 3 checks pass/m);
    assert.match(head, /^Levels: 1 surface, 1 test, 1 structure \(stated by the author; no script sees if a check drives the real thing\)$/m);
    assert.doesNotMatch(head, /Each check is a structure check/);
  });
});

test("level: when each check is a structure check, the first part of the evidence says so", () => {
  const dir = mkdtempSync(join(tmpdir(), "onus-levels-"));
  try {
    mkdirSync(join(dir, "acceptance/s1"), { recursive: true });
    writeFileSync(join(dir, "acceptance/s1/1-a.sh"), check("a", "structure"));
    writeFileSync(join(dir, "acceptance/s1/2-b.sh"), check("b", "structure"));
    writeFileSync(join(dir, "acceptance/s1/3-c.sh"), check("c"));
    assert.deepEqual(levelLines(dir, "s1", ["1-a.sh", "2-b.sh"])[1], "Each check is a structure check: no check drives the real surface or runs a behaviour test.");
    assert.equal(levelLines(dir, "s1", ["1-a.sh", "2-b.sh", "3-c.sh"]).length, 1, "a check with no level is not a structure check");
    assert.deepEqual(levelLines(dir, "s1", ["3-c.sh"]), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
