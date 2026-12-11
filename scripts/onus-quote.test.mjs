// Paths that git quotes (core.quotePath): a non-ASCII name, a name with a space, one with a double quote. Each read of
// file paths from git in onus.mjs, onus-more.mjs and onus-probe.mjs must give the real path. The fixture sets
// core.quotePath=true (git's default) in its own repository, so the machine's git config does not hide the bug.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { gitPaths } from "./onus.mjs";
import { statusPaths, unquote } from "./onus-more.mjs";
import { diffSize, numstat, touched } from "./onus-more.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const DJANGO = "tests/staticfiles_tests/apps/test/static/test/⊗.txt";
const QUOTE = 'tests/data/say "hi".txt';
const ODD = [DJANGO, "tests/data/with space.txt", QUOTE, "tests/données/café.test.mjs"];
const CHECK = `// level: surface\nimport { readFileSync } from "node:fs";\nif (!readFileSync("app.txt", "utf8").includes("hello")) { console.log("no hello"); process.exit(1); }\nconsole.log("hello");\n`;

/** Sprint s1 locked in a repository with the odd test files and core.quotePath=true; the plan commit, the work commit. */
function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-quote-test-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  const onus = (...args) => { const r = spawnSync("node", [CLI, ...args], { cwd: root, encoding: "utf8", env: ENV }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  git("config", "core.quotePath", "true");
  put("app.txt", "nothing\n");
  for (const f of ODD) put(f, "data\n");
  commit("base");
  assert.match(git("ls-files"), /\\342\\212\\227/, "the fixture's git quotes the non-ASCII path");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put("acceptance/s1/1-hello.mjs", CHECK);
  const l = onus("lock", "s1", "--no-tests");
  assert.equal(l.code, 0, l.out);
  commit("plan: s1");
  put("app.txt", "hello\n");
  commit("work");
  const tampers = (out) => out.split("\n").filter((x) => x.startsWith("tamper: "));
  return { root, git, put, commit, onus, tampers, done: () => rmSync(root, { recursive: true, force: true }) };
}

test("verify passes when nothing changed, with test files whose paths git quotes", () => {
  const f = fixture();
  try {
    const v = f.onus("verify", "s1");
    assert.deepEqual(f.tampers(v.out), []);
    assert.equal(v.code, 0, v.out);
    assert.match(v.out, /verify: pass/);
  } finally { f.done(); }
});

test("a test file deleted after the plan commit is named by its real path", () => {
  const f = fixture();
  try {
    for (const gone of [DJANGO, QUOTE]) {
      f.git("rm", "-q", "--", gone);
      f.git("commit", "-q", "-m", "delete");
      const v = f.onus("verify", "s1");
      assert.equal(v.code, 2, v.out);
      assert.deepEqual(f.tampers(v.out), [`tamper: test file deleted: ${gone}`]);
      f.git("reset", "-q", "--hard", "HEAD~1");
    }
  } finally { f.done(); }
});

test("a test mark added to a test file with a double quote and a non-ASCII name is named by its real path", () => {
  const f = fixture();
  try {
    const file = 'tests/données/"q" ⊗.test.mjs';
    const mark = [".", "skip"].join(""); // not written whole here: Onus would see a test mark in this file
    f.put(file, `it${mark}('x', () => {});\n`);
    f.commit("mark");
    const v = f.onus("verify", "s1");
    assert.deepEqual(f.tampers(v.out), [`tamper: test mark added: ${file} (${mark})`]);
  } finally { f.done(); }
});

test("the git reads give real paths: lists, status, numstat, changed files", () => {
  const f = fixture();
  try {
    assert.deepEqual(gitPaths(f.root, "ls-files", "tests").sort(), [...ODD].sort());
    const moved = "tests/data/moved ⊗.txt";
    f.git("mv", "--", QUOTE, moved);
    f.put(DJANGO, "data\nmore\n");
    f.put('new "file".txt', "x\n");
    assert.deepEqual(statusPaths(f.root).sort(), [DJANGO, QUOTE, moved, 'new "file".txt'].sort());
    f.git("add", "-A");
    f.git("commit", "-q", "-m", "more");
    const plan = f.git("log", "--format=%H", "--diff-filter=A", "--", "acceptance/s1/LOCK.json");
    assert.deepEqual(diffSize(f.root, plan), { added: 3, removed: 1, files: 4 });
    const changed = touched(f.root, "main").changed;
    for (const p of [DJANGO, moved, 'new "file".txt', "acceptance/s1/LOCK.json"]) assert.ok(changed.includes(p), `${p} in ${changed.join(", ")}`);
  } finally { f.done(); }
});

test("unquote and numstat read git's quoted and -z forms", () => {
  assert.equal(unquote('"b/tests/\\342\\212\\227 say \\"hi\\"\\t.txt"'), 'b/tests/⊗ say "hi"\t.txt');
  assert.equal(unquote("b/tests/with space.txt\t"), "b/tests/with space.txt");
  assert.equal(unquote("b/plain.txt"), "b/plain.txt");
  assert.deepEqual(numstat('1\t2\tsay "hi".txt\0-\t-\t⊗.bin\x000\t0\t\0old.txt\0new ⊗.txt\0'), [
    { a: "1", r: "2", path: 'say "hi".txt' },
    { a: "-", r: "-", path: "⊗.bin" },
    { a: "0", r: "0", path: "new ⊗.txt" },
  ]);
});
