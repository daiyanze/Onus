// `onus probe --blocks`: the paragraphs of added lines that no check depends on, and the checks that no paragraph
// changes (scripts/onus-probe.mjs). Each rule here has its test.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { lock, runCheck, verify } from "./onus.mjs";
import { addedLines, blockUnits, blocksReport, hunks, moveLine, paragraphs, probe, probeSprint, sprintWork } from "./onus-probe.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");
const HELLO = 'grep -q hello a.txt && echo "a.txt says hello"\n';

/** A repository with a.txt and c.txt on main, and the branch `work` checked out; `sprint` locks, works, verifies. */
function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-probe-blocks-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "-m", message); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("a.txt", "nothing yet\n");
  put("c.txt", "keep me\n\nold para\n");
  commit("base");
  git("checkout", "-q", "-b", "work");
  const sprint = (name, checks, files) => {
    put(`acceptance/${name}/REQUEST.md`, `Sprint ${name}.\n`);
    for (const [file, text] of Object.entries(checks)) put(`acceptance/${name}/${file}`, text);
    lock(root, name);
    commit(`plan: ${name}`);
    for (const [file, text] of Object.entries(files)) put(file, text);
    commit(`work: ${name}`);
    assert.equal(verify(root, name).result, "pass");
    commit(`evidence: ${name}`);
  };
  return { root, git, put, commit, sprint, done: () => rmSync(root, { recursive: true, force: true }) };
}

test("blocks: a paragraph is a run of lines with no empty line; a line of only spaces is empty", () => {
  assert.deepEqual(paragraphs(["a", "b", "", "c", "  ", "d", "e", ""]), [[0, 1], [3, 3], [5, 6]]);
  assert.deepEqual(paragraphs(["", ""]), []);
});

test("blocks: the added lines of a diff, and an old line moved to its place after later hunks (null when a hunk changes it)", () => {
  const hs = hunks("@@ -1 +1 @@\n-x\n+y\n@@ -3,0 +4,2 @@\n+p\n+q\n@@ -6,2 +8,0 @@\n-r\n-s\n");
  assert.deepEqual(hs, [{ a: 1, b: 1, c: 1, d: 1 }, { a: 3, b: 0, c: 4, d: 2 }, { a: 6, b: 2, c: 8, d: 0 }]);
  assert.deepEqual(addedLines(hs), [1, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => moveLine(n, hs)), [null, 2, 3, 6, 7, null, null, 8]);
});

test("blocks: one unit for each paragraph with added lines; back removes only those lines, again puts the file back", () => {
  const f = fixture();
  try {
    f.sprint("s1", { "1-hello.sh": HELLO }, { "a.txt": "hello\n", "c.txt": "keep me\nnew line\n\nold para\n", "n.txt": "x\ny\n\nz" });
    // A later commit adds a line above: the added lines move with it.
    f.put("c.txt", "top\n\nkeep me\nnew line\n\nold para\n");
    f.commit("later");
    const units = blockUnits(f.root, sprintWork(f.root, "s1"));
    assert.deepEqual(units.map((u) => u.name), ["a.txt:1-1", "c.txt:3-4", "n.txt:1-2", "n.txt:4-4"]);
    const c = units[1];
    c.back(f.root);
    assert.equal(readFileSync(join(f.root, "c.txt"), "utf8"), "top\n\nkeep me\n\nold para\n");
    c.again(f.root);
    units[3].back(f.root);
    assert.equal(readFileSync(join(f.root, "n.txt"), "utf8"), "x\ny\n");
    units[3].again(f.root);
    assert.equal(f.git("status", "--porcelain"), "");
  } finally { f.done(); }
});

test("blocks: every check runs for each paragraph; the free paragraphs and the checks that no paragraph changes", () => {
  const f = fixture();
  try {
    f.sprint("s1", {
      "1-hello.sh": HELLO,
      "2-slow-hello.sh": `sleep 0.2\n${HELLO}`,
      "3-keep.sh": 'grep -q "keep me" c.txt && test -e d.txt && echo kept\n',
    }, { "a.txt": "hello\n", "c.txt": "keep me\nnew line\n\nold para\n", "d.txt": "one\n\ntwo\n" });
    const r = probeSprint(f.root, f.root, "s1", { runCheck, blocks: true });
    assert.deepEqual(r.blocks, { free: ["c.txt:1-2", "d.txt:1-1", "d.txt:3-3"], unknown: [], units: 4, kept: ["3-keep.sh"] });
    assert.equal(probeSprint(f.root, f.root, "s1", { runCheck }).blocks, undefined);
    assert.equal(f.git("status", "--porcelain"), "");
  } finally { f.done(); }
});

test("blocks: the report gives the count of free paragraphs and each check that no paragraph changes", () => {
  const said = [];
  blocksReport("s1", { free: ["c.txt:1-2"], units: 3, kept: ["2-free.sh", "3-keep.sh"] }, (l) => said.push(l));
  assert.deepEqual(said, [
    "probe: s1: 1 of 3 paragraphs with added lines have no check that depends on them",
    "  c.txt:1-2",
    "probe: s1: no paragraph changes these 2 checks: it passes whatever these files say",
    "  2-free.sh",
    "  3-keep.sh",
  ]);
  said.length = 0;
  blocksReport("s1", { free: [], units: 1, kept: [] }, (l) => said.push(l));
  assert.deepEqual(said, ["probe: s1: 0 of 1 paragraphs with added lines have no check that depends on them", "probe: s1: each check depends on a paragraph with added lines"]);
});

test("blocks: the command line with --blocks gives exit 0 and the report; the repository does not change", () => {
  const f = fixture();
  try {
    f.sprint("s1", { "1-hello.sh": HELLO }, { "a.txt": "hello\n", "e.txt": "e\n" });
    const before = [f.git("rev-parse", "HEAD"), f.git("status", "--porcelain", "--ignored"), f.git("worktree", "list", "--porcelain")];
    const r = spawnSync("node", [CLI, "probe", "s1", "--blocks"], { cwd: f.root, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /\nprobe: s1: 1 of 2 paragraphs with added lines have no check that depends on them\n {2}e\.txt:1-1\nprobe: s1: each check depends on a paragraph with added lines\n$/);
    assert.deepEqual([f.git("rev-parse", "HEAD"), f.git("status", "--porcelain", "--ignored"), f.git("worktree", "list", "--porcelain")], before);
    const said = [];
    probe(f.root, ["s1"], { runCheck, say: (l) => said.push(l) });
    assert.equal(said.some((l) => /paragraph/.test(l)), false);
  } finally { f.done(); }
});
